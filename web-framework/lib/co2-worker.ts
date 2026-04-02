// lib/co2-worker.ts
import connectDB from "@/lib/mongoose";
import { LLMPrompt } from "@/lib/models/LLMPrompt";

const FLASK_URL        = process.env.FLASK_SERVICE_URL ?? "http://localhost:5001";
const POLL_MS          = Number(process.env.CO2_WORKER_POLL_MS   ?? 5_000);
const BATCH            = Number(process.env.CO2_WORKER_BATCH_SIZE ?? 10);
const MAX_RETRY        = Number(process.env.CO2_WORKER_MAX_RETRY  ?? 3);

interface FlaskResult {
  energy_kwh: number;
  co2_grams: number;
  water_liters: number;
  cloud: { grid_zone: string };
  grid_data: { carbon_intensity_g_per_kwh: number };
}

async function ensureSchema(): Promise<void> {
  // Not strictly needed in MongoDB, just ensuring connection
  await connectDB();
  console.log("[CO2Worker] ✅ MongoDB ready");
}

async function checkFlaskHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${FLASK_URL}/health`, {
      signal: AbortSignal.timeout(5_000),
    });
    if (res.ok) {
      const body = await res.json().catch(() => ({}));
      console.log(`[CO2Worker] ✅ Flask UP — ${body.service ?? "ok"} at ${FLASK_URL}`);
      return true;
    }
    console.warn(`[CO2Worker] ⚠️  Flask at ${FLASK_URL} responded HTTP ${res.status}`);
    return false;
  } catch (err: any) {
    console.error(
      `\n[CO2Worker] ❌ FLASK IS UNREACHABLE at ${FLASK_URL}\n` +
      `  ➜ Error detail: ${err.message}\n`
    );
    return false;
  }
}

async function fetchPending(): Promise<any[]> {
  const prompts = await LLMPrompt.find({
    co2_calculated: false,
    input_tokens: { $ne: null },
    output_tokens: { $ne: null },
    model_name: { $ne: null },
    $or: [{ retry_count: { $exists: false } }, { retry_count: { $lt: MAX_RETRY } }]
  }).sort({ captured_at: 1 }).limit(BATCH);

  return prompts;
}

async function callFlask(row: any): Promise<FlaskResult> {
  const res = await fetch(`${FLASK_URL}/calculate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model_name:     row.model_name,
      input_tokens:   row.input_tokens,
      output_tokens:  row.output_tokens,
      cached:         row.is_cached ?? false,
      cloud_provider: row.cloud_provider ?? "gcp",
      cloud_region:   row.cloud_region   ?? "asia-south1",
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Flask HTTP ${res.status}: ${txt.slice(0, 200)}`);
  }

  const data = await res.json();

  if (typeof data.co2_grams    !== "number") throw new Error("Flask response missing co2_grams");
  if (typeof data.energy_kwh   !== "number") throw new Error("Flask response missing energy_kwh");
  if (typeof data.water_liters !== "number") throw new Error("Flask response missing water_liters");

  return data as FlaskResult;
}

async function persistResult(id: string, r: FlaskResult): Promise<void> {
  await LLMPrompt.updateOne({ _id: id }, {
    $set: {
      energy_kwh: Math.max(0, r.energy_kwh),
      co2_grams: Math.max(0, r.co2_grams),
      water_liters: Math.max(0, r.water_liters),
      grid_zone: r.cloud?.grid_zone ?? "UNKNOWN",
      carbon_intensity_g_per_kwh: r.grid_data?.carbon_intensity_g_per_kwh ?? 0,
      co2_calculated: true,
      retry_count: 0,
      last_error: null
    }
  });
}

async function markFailure(id: string, msg: string): Promise<void> {
  await LLMPrompt.updateOne({ _id: id }, {
    $inc: { retry_count: 1 },
    $set: { last_error: msg.slice(0, 500) }
  });
}

async function tick(): Promise<void> {
  try {
    const rows = await fetchPending();

    if (rows.length === 0) {
      return;
    }

    console.log(`[CO2Worker] ⚙️  Processing ${rows.length} row(s)…`);

    for (const row of rows) {
      try {
        const result = await callFlask(row);
        await persistResult(row._id.toString(), result);
        console.log(`[CO2Worker] ✅ id=${row._id} model=${row.model_name} → co2=${result.co2_grams}g`);
      } catch (err: any) {
        console.error(`[CO2Worker] ❌ id=${row._id} → ${err.message}`);
        await markFailure(row._id.toString(), err.message);
      }
    }
  } catch (err) {
    console.error("[CO2Worker] tick database error:", err);
  }
}

let timer: NodeJS.Timeout | null = null;
let running = false;

export async function startCO2Worker(): Promise<void> {
  if (running) {
    console.log("[CO2Worker] Already running — skipping duplicate start");
    return;
  }

  console.log(`\n[CO2Worker] ═══════════════════════════════════`);
  console.log(`[CO2Worker]  Starting CO₂ background worker`);
  console.log(`[CO2Worker]  Flask  : ${FLASK_URL}`);
  console.log(`[CO2Worker]  Poll   : every ${POLL_MS}ms`);
  console.log(`[CO2Worker]  Batch  : ${BATCH} rows/tick`);
  console.log(`[CO2Worker]  Retries: max ${MAX_RETRY}`);
  console.log(`[CO2Worker] ═══════════════════════════════════\n`);

  try {
    await ensureSchema();
  } catch (err) {
    console.error("[CO2Worker] Schema setup failed — worker will NOT start:", err);
    return;
  }

  await checkFlaskHealth();

  running = true;

  const loop = async () => {
    try {
      await tick();
    } catch (err) {
      console.error("[CO2Worker] tick error:", err);
    }
    timer = setTimeout(loop, POLL_MS);
  };

  loop();
  console.log("[CO2Worker] ✅ Worker started");
}

export function stopCO2Worker(): void {
  if (timer) { clearTimeout(timer); timer = null; }
  running = false;
  console.log("[CO2Worker] Stopped");
}