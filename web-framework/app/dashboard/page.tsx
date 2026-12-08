"use client";

import {
  Leaf,
  RefreshCw,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback } from "react";
import { AppShell, AppShellUser } from "@/components/AppShell";

interface Summary {
  total_prompts: number;
  total_tokens: number;
  total_co2_kg: number;
  total_co2_grams: number;
  total_energy_kwh: number;
  total_water_liters: number;
  tokens_saved: number;
  efficiency_score: number;
  cache_efficiency: number;
  avg_co2_per_prompt: number;
  avg_tokens_per_prompt: number;
  unique_models_used: number;
  pending_calculations: number;
}

interface TSSPoint {
  date: string;
  prompts: number;
  co2_grams: number;
  co2_kg: number;
  energy_kwh: number;
  tokens: number;
}

interface ModelRow {
  model: string;
  llm: string;
  usage_count: number;
  total_co2_grams: number;
  avg_co2_per_prompt: number;
  efficiency_score: number;
}

interface HourlyPoint {
  hour: number;
  prompts: number;
  avg_co2: number;
}

interface Recommendation {
  id: string;
  priority: "high" | "medium" | "low";
  category: string;
  title: string;
  description: string;
  impact: string;
  action: string;
  saving_pct: number;
}

interface AnalyticsData {
  summary: Summary;
  timeSeries: TSSPoint[];
  modelBreakdown: ModelRow[];
  hourlyPattern: HourlyPoint[];
  cloudBreakdown: {
    provider: string;
    region: string;
    usage_count: number;
    total_co2_grams: number;
  }[];
}

interface AWSMetrics {
  total_months: number;
  total_emissions: number;
  avg_monthly_emissions: number;
  peak_emissions: number;
  lowest_emissions: number;
}

interface AWSMonthlyTrend {
  metric_month: string;
  total_mbm_emissions: number;
  total_lbm_emissions: number;
  mom_change_percentage: number | null;
  total_records: number;
}

interface AWSService {
  product_code: string;
  total_emissions: number;
  record_count: number;
  avg_emissions: number;
}

interface AWSRegion {
  location: string;
  total_emissions: number;
  record_count: number;
  avg_emissions: number;
}

interface AWSRecommendation {
  id: string;
  category: string;
  priority: string;
  title: string;
  description: string;
  potential_co2_reduction: number;
  action_items: string[];
  related_service: string | null;
  related_region: string | null;
  generated_at: string;
}

interface AWSAnalytics {
  metrics: AWSMetrics;
  trends: AWSMonthlyTrend[];
  topServices: AWSService[];
  topRegions: AWSRegion[];
  recommendations: AWSRecommendation[];
}

const REFRESH_MS = 30_000;

const fmt = (n: number, d = 0) =>
  n.toLocaleString("en-US", { maximumFractionDigits: d });
const fmtCO2 = (g: number) =>
  g >= 1000 ? `${(g / 1000).toFixed(2)} kg CO₂` : `${g.toFixed(2)} g CO₂`;
const fmtMT = (mt: unknown) => {
  const value = Number(mt);
  if (Number.isNaN(value)) return "0.000 mtCO₂e";
  return `${value.toFixed(3)} mtCO₂e`;
};
const pct = (n: number) => `${n.toFixed(1)}%`;

function deriveRecommendations(data: AnalyticsData): Recommendation[] {
  const recs: Recommendation[] = [];
  const s = data.summary;

  if (s.cache_efficiency < 20) {
    recs.push({
      id: "rec-cache",
      priority: "high",
      category: "Prompt caching",
      title: "Enable prompt caching",
      description: `Your cache hit rate is ${pct(s.cache_efficiency)}. Caching repeated system prompts cuts redundant token processing.`,
      impact: `~${fmtCO2(s.total_co2_grams * 0.3)} potential savings`,
      action: "Pass cache_control on static system prompts and shared context.",
      saving_pct: 30,
    });
  }

  const sorted = [...data.modelBreakdown].sort(
    (a, b) => b.avg_co2_per_prompt - a.avg_co2_per_prompt
  );
  const heaviest = sorted[0];
  if (heaviest && heaviest.avg_co2_per_prompt > 0.5) {
    recs.push({
      id: "rec-model",
      priority: "high",
      category: "Model selection",
      title: `Route simple tasks away from ${heaviest.model}`,
      description: `${heaviest.model} averages ${fmtCO2(heaviest.avg_co2_per_prompt)} per prompt. Smaller models handle classification and extraction with lower energy use.`,
      impact: `Up to ${fmtCO2(heaviest.total_co2_grams * 0.5)} potential savings`,
      action: "Route classification and summarization calls to gpt-4o-mini or claude-3-haiku.",
      saving_pct: 50,
    });
  }

  const peakHour = data.hourlyPattern.reduce(
    (a, b) => (b.avg_co2 > a.avg_co2 ? b : a),
    data.hourlyPattern[0] ?? { hour: 0, avg_co2: 0, prompts: 0 }
  );
  if (peakHour.avg_co2 > s.avg_co2_per_prompt * 1.3) {
    recs.push({
      id: "rec-timing",
      priority: "medium",
      category: "Scheduling",
      title: `Shift batch jobs away from ${String(peakHour.hour).padStart(2, "0")}:00`,
      description: `Average emissions peak around ${String(peakHour.hour).padStart(2, "0")}:00. Deferring non-urgent batch runs to off-peak hours reduces grid intensity impact.`,
      impact: "10–20% lower CO₂ per token",
      action: "Schedule non-interactive batch inference between 22:00 and 06:00.",
      saving_pct: 15,
    });
  }

  if (s.avg_tokens_per_prompt > 2000) {
    recs.push({
      id: "rec-tokens",
      priority: "medium",
      category: "Prompt length",
      title: "Trim average token count per prompt",
      description: `Prompts average ${fmt(s.avg_tokens_per_prompt)} tokens. Shorter context windows directly lower energy per request.`,
      impact: `~${fmtCO2(s.total_co2_grams * 0.15)} potential savings`,
      action: "Audit system prompts over 500 tokens and retrieve only top-k relevant chunks.",
      saving_pct: 15,
    });
  }

  if (data.cloudBreakdown.some((c) => c.total_co2_grams > 0)) {
    recs.push({
      id: "rec-region",
      priority: "low",
      category: "Regions",
      title: "Prefer lower-carbon cloud regions",
      description:
        "Running inference in lower-carbon grids (such as eu-west-1 or us-west-2) reduces emissions compared with coal-heavy regions.",
      impact: "30–60% CO₂ reduction",
      action: "Benchmark latency in eu-west-1 or us-west-2 for non-regional workloads.",
      saving_pct: 40,
    });
  }

  if (s.total_water_liters > 10) {
    recs.push({
      id: "rec-water",
      priority: "low",
      category: "Water usage",
      title: "Reduce data-center water consumption",
      description: `Workloads have used an estimated ${s.total_water_liters.toFixed(1)} L of cooling water.`,
      impact: "Lower cooling footprint",
      action: "Select regions with published low Water Usage Effectiveness (WUE).",
      saving_pct: 20,
    });
  }

  return recs.slice(0, 5);
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles =
    priority === "high"
      ? "bg-red-50 text-red-700 border-red-200"
      : priority === "medium"
        ? "bg-amber-50 text-amber-700 border-amber-200"
        : "bg-slate-100 text-slate-700 border-slate-200";
  const label =
    priority === "high" ? "High" : priority === "medium" ? "Medium" : "Low";
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles}`}
    >
      {label}
    </span>
  );
}

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: unknown; color?: string }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900">
      <p className="mb-1 font-medium text-slate-700">{label}</p>
      {payload.map((entry, idx) => (
        <p key={idx} className="text-slate-600">
          {entry.name}:{" "}
          <span className="font-semibold text-slate-900">
            {typeof entry.value === "number" ? entry.value.toFixed(3) : String(entry.value ?? "")}
          </span>
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AppShellUser | null>(null);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [awsData, setAwsData] = useState<AWSAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [awsLoading, setAwsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState("30d");
  const [awsTimeRange, setAwsTimeRange] = useState("6");
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [recOpen, setRecOpen] = useState<string | null>(null);
  const [showTrendTable, setShowTrendTable] = useState(false);
  const [showAwsTrendTable, setShowAwsTrendTable] = useState(false);

  const fetchAll = useCallback(async () => {
    try {
      const [uRes, aRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch(`/api/analytics?timeRange=${timeRange}&groupBy=day`),
      ]);
      if (uRes.ok) {
        const u = await uRes.json();
        if (!u.error) setUser(u);
      }
      if (aRes.ok) {
        const a = await aRes.json();
        if (a.success && a.data) setData(a.data);
      }
    } catch (e) {
      console.error("Failed to fetch dashboard analytics:", e);
    } finally {
      setLoading(false);
      setLastRefresh(new Date());
    }
  }, [timeRange]);

  const fetchAWSData = useCallback(async () => {
    setAwsLoading(true);
    try {
      const res = await fetch(`/api/aws-tracker?type=overview&timeRange=${awsTimeRange}`);
      if (res.ok) {
        const result = await res.json();
        if (result.success) setAwsData(result.data);
      }
    } catch (e) {
      console.error("Failed to fetch AWS analytics:", e);
    } finally {
      setAwsLoading(false);
    }
  }, [awsTimeRange]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    fetchAWSData();
  }, [fetchAWSData]);

  useEffect(() => {
    const t = setInterval(fetchAll, REFRESH_MS);
    return () => clearInterval(t);
  }, [fetchAll]);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  const s = data?.summary;
  const recs = data ? deriveRecommendations(data) : [];
  const hasAWSData = Boolean(awsData && awsData.metrics && awsData.metrics.total_emissions > 0);

  const sidebarNote = s ? (
    <div className="flex items-center gap-2">
      {s.pending_calculations > 0 ? (
        <>
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span className="text-amber-700">{s.pending_calculations} prompts queued</span>
        </>
      ) : (
        <>
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden="true" />
          <span>CO₂ worker active</span>
        </>
      )}
    </div>
  ) : null;

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-md border border-slate-300 bg-white" role="group" aria-label="Time range">
        {["7d", "30d", "90d"].map((r, idx) => (
          <button
            key={r}
            type="button"
            onClick={() => setTimeRange(r)}
            aria-pressed={timeRange === r}
            className={`px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
              idx > 0 ? "border-l border-slate-300" : ""
            } ${
              timeRange === r
                ? "bg-slate-100 text-slate-900"
                : "bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            {r}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={fetchAll}
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
      >
        <RefreshCw className="h-4 w-4 text-slate-500" aria-hidden="true" />
        <span>Refresh</span>
      </button>
    </div>
  );

  if (loading) {
    return (
      <AppShell
        user={user}
        onSignOut={handleSignOut}
        title="Dashboard"
        description="LLM usage, emissions, and cloud footprint overview."
      >
        <p className="text-sm text-slate-600">Loading dashboard…</p>
      </AppShell>
    );
  }

  const sustainabilityScores = s
    ? [
        { metric: "Cache hit rate", value: `${s.cache_efficiency.toFixed(1)}%` },
        { metric: "Overall efficiency", value: `${s.efficiency_score}%` },
        { metric: "Average CO₂ per prompt", value: fmtCO2(s.avg_co2_per_prompt) },
        { metric: "Average prompt length", value: `${fmt(s.avg_tokens_per_prompt)} tokens` },
        { metric: "Cooling water used", value: `${s.total_water_liters.toFixed(2)} L` },
      ]
    : [];

  return (
    <AppShell
      user={user}
      onSignOut={handleSignOut}
      title="Dashboard"
      description={
        lastRefresh
          ? `LLM usage, emissions, and cloud footprint overview. Updated ${lastRefresh.toLocaleTimeString()}.`
          : "LLM usage, emissions, and cloud footprint overview."
      }
      actions={headerActions}
      sidebarNote={sidebarNote}
    >
      {!s || s.total_prompts === 0 ? (
        <section className="rounded-lg border border-slate-200 bg-white p-8">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">No tracked usage yet</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            Prompt counts, model emissions, and efficiency metrics appear here once a project records LLM or SDK usage.
          </p>
          <div className="mt-4">
            <Link
              href="/projects"
              className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              Open projects
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* LLM Overview KPIs */}
          <section aria-labelledby="llm-overview-heading" className="space-y-4">
            <h2 id="llm-overview-heading" className="text-lg font-semibold tracking-tight text-slate-900">
              LLM usage ({timeRange})
            </h2>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-slate-200 bg-white p-4">
                <dt className="text-xs text-slate-500">Total prompts</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {fmt(s.total_prompts)}
                </dd>
                <p className="mt-1 text-xs text-slate-500">{fmt(s.total_tokens)} tokens total</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-4">
                <dt className="text-xs text-slate-500">CO₂ emitted</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {s.total_co2_kg.toFixed(3)} kg CO₂
                </dd>
                <p className="mt-1 text-xs text-slate-500">
                  {fmtCO2(s.avg_co2_per_prompt)} average per prompt
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-4">
                <dt className="text-xs text-slate-500">Tokens saved by caching</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-green-700">
                  {fmt(s.tokens_saved)} tokens
                </dd>
                <p className="mt-1 text-xs text-slate-500">{pct(s.cache_efficiency)} cache hit rate</p>
              </div>
              <div className="rounded-md border border-slate-200 bg-white p-4">
                <dt className="text-xs text-slate-500">Efficiency score</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {s.efficiency_score}%
                </dd>
                <p className="mt-1 text-xs text-slate-500">{s.unique_models_used} models tracked</p>
              </div>
            </dl>
          </section>

          {/* Daily Trend Chart + Table Equivalent & Summary Metrics */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-6 lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-slate-900">
                    Daily CO₂ emissions
                  </h3>
                  <p className="text-xs text-slate-500">Grams of CO₂ emitted per day (g CO₂)</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTrendTable((v) => !v)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                >
                  {showTrendTable ? "Show chart" : "Show table"}
                </button>
              </div>

              {showTrendTable ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                        <th className="px-3 py-2 text-left font-medium">Date</th>
                        <th className="px-3 py-2 text-right font-medium">Prompts</th>
                        <th className="px-3 py-2 text-right font-medium">Tokens</th>
                        <th className="px-3 py-2 text-right font-medium">CO₂ (g CO₂)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {data!.timeSeries.map((pt) => (
                        <tr key={pt.date}>
                          <td className="px-3 py-2 text-slate-900">{pt.date}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                            {fmt(pt.prompts)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                            {fmt(pt.tokens)}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium text-slate-900">
                            {pt.co2_grams.toFixed(2)} g CO₂
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data!.timeSeries}>
                      <CartesianGrid stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        tickFormatter={(v) => String(v).slice(5)}
                        axisLine={{ stroke: "#e2e8f0" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                        unit=" g"
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar
                        dataKey="co2_grams"
                        name="Emissions (g CO₂)"
                        fill="#16a34a"
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Efficiency & Resource Summary (table equivalent) */}
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Resource summary
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">Energy, water, and efficiency metrics</p>
              <dl className="mt-4 divide-y divide-slate-200 text-sm">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600">Energy used</dt>
                  <dd className="font-medium tabular-nums text-slate-900">
                    {s.total_energy_kwh.toFixed(4)} kWh
                  </dd>
                </div>
                {sustainabilityScores.map((row) => (
                  <div key={row.metric} className="flex items-center justify-between py-2.5">
                    <dt className="text-slate-600">{row.metric}</dt>
                    <dd className="font-medium tabular-nums text-slate-900">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* Model Breakdown Table */}
          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold tracking-tight text-slate-900">
                Model breakdown
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Prompt volume and carbon footprint by model
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="px-6 py-3 text-left font-medium">Model</th>
                    <th className="px-6 py-3 text-left font-medium">Provider</th>
                    <th className="px-6 py-3 text-right font-medium">Prompts</th>
                    <th className="px-6 py-3 text-right font-medium">Avg CO₂ / prompt</th>
                    <th className="px-6 py-3 text-right font-medium">Total CO₂</th>
                    <th className="px-6 py-3 text-right font-medium">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data!.modelBreakdown.slice(0, 10).map((m, i) => (
                    <tr key={`${m.model}-${i}`} className="hover:bg-slate-50">
                      <td className="px-6 py-3 font-medium text-slate-900">{m.model}</td>
                      <td className="px-6 py-3 capitalize text-slate-600">{m.llm}</td>
                      <td className="px-6 py-3 text-right tabular-nums text-slate-700">
                        {fmt(m.usage_count)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-slate-700">
                        {fmtCO2(m.avg_co2_per_prompt)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums font-medium text-slate-900">
                        {fmtCO2(m.total_co2_grams)}
                      </td>
                      <td className="px-6 py-3 text-right tabular-nums text-green-700 font-medium">
                        {m.efficiency_score}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recommendations */}
          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-slate-900">
                  Recommendations
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Actions derived from your recent LLM usage
                </p>
              </div>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                {recs.length} {recs.length === 1 ? "item" : "items"}
              </span>
            </div>

            {recs.length === 0 ? (
              <p className="px-6 py-6 text-sm text-slate-600">
                No urgent optimization actions found for this time window.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {recs.map((rec) => {
                  const open = recOpen === rec.id;
                  return (
                    <div key={rec.id}>
                      <button
                        type="button"
                        onClick={() => setRecOpen(open ? null : rec.id)}
                        aria-expanded={open}
                        className="flex w-full items-center gap-3 px-6 py-4 text-left hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                      >
                        <PriorityBadge priority={rec.priority} />
                        <span className="hidden w-32 shrink-0 truncate text-xs text-slate-500 sm:inline">
                          {rec.category}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">
                          {rec.title}
                        </span>
                        <span className="shrink-0 text-xs font-medium text-green-700">
                          ~{rec.saving_pct}% saving
                        </span>
                        {open ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                        )}
                      </button>
                      {open && (
                        <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 text-sm text-slate-600">
                          <p className="max-w-2xl">{rec.description}</p>
                          <p className="mt-2 font-medium text-slate-900">Next step: {rec.action}</p>
                          <p className="mt-1 text-xs text-slate-500">Estimated impact: {rec.impact}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* AWS Cloud Carbon Section */}
          <section aria-labelledby="aws-overview-heading" className="space-y-6 border-t border-slate-200 pt-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 id="aws-overview-heading" className="text-lg font-semibold tracking-tight text-slate-900">
                  AWS cloud carbon footprint
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Infrastructure emissions from Customer Carbon Footprint Tool exports
                </p>
              </div>
              {hasAWSData && (
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-md border border-slate-300 bg-white" role="group" aria-label="AWS months">
                    {["3", "6", "12"].map((m, idx) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setAwsTimeRange(m)}
                        aria-pressed={awsTimeRange === m}
                        className={`px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
                          idx > 0 ? "border-l border-slate-300" : ""
                        } ${
                          awsTimeRange === m
                            ? "bg-slate-100 text-slate-900"
                            : "bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                      >
                        {m} mo
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={fetchAWSData}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    <RefreshCw className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Refresh</span>
                  </button>
                </div>
              )}
            </div>

            {awsLoading ? (
              <p className="text-sm text-slate-600">Loading AWS footprint data…</p>
            ) : !hasAWSData ? (
              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <p className="text-sm text-slate-600">
                  Upload an AWS Customer Carbon Footprint CSV export to view monthly service and region emissions.
                </p>
                <div className="mt-4">
                  <Link
                    href="/aws-tracker"
                    className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    Upload AWS data
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs text-slate-500">Total MBM emissions</dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                      {fmtMT(awsData!.metrics.total_emissions)}
                    </dd>
                    <p className="mt-1 text-xs text-slate-500">Market-based method</p>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs text-slate-500">Peak record</dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                      {fmtMT(awsData!.metrics.peak_emissions)}
                    </dd>
                    <p className="mt-1 text-xs text-slate-500">Highest service entry</p>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs text-slate-500">Monthly average</dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-green-700">
                      {fmtMT(awsData!.metrics.avg_monthly_emissions)}
                    </dd>
                    <p className="mt-1 text-xs text-slate-500">Per active month</p>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white p-4">
                    <dt className="text-xs text-slate-500">Months tracked</dt>
                    <dd className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                      {fmt(awsData!.metrics.total_months)}
                    </dd>
                    <p className="mt-1 text-xs text-slate-500">Reporting periods</p>
                  </div>
                </dl>

                {/* Monthly Trend Chart + Table Toggle */}
                <div className="rounded-lg border border-slate-200 bg-white p-6">
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold tracking-tight text-slate-900">
                        Monthly emissions trend
                      </h3>
                      <p className="text-xs text-slate-500">
                        Market-based (green) vs. location-based (slate) in mtCO₂e
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAwsTrendTable((v) => !v)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                    >
                      {showAwsTrendTable ? "Show chart" : "Show table"}
                    </button>
                  </div>

                  {showAwsTrendTable ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                            <th className="px-4 py-2 text-left font-medium">Month</th>
                            <th className="px-4 py-2 text-right font-medium">MBM (mtCO₂e)</th>
                            <th className="px-4 py-2 text-right font-medium">LBM (mtCO₂e)</th>
                            <th className="px-4 py-2 text-right font-medium">Records</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {awsData!.trends
                            .slice()
                            .reverse()
                            .map((t) => (
                              <tr key={t.metric_month}>
                                <td className="px-4 py-2 text-slate-900">
                                  {new Date(t.metric_month).toLocaleDateString("en-US", {
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </td>
                                <td className="px-4 py-2 text-right tabular-nums font-medium text-slate-900">
                                  {fmtMT(t.total_mbm_emissions)}
                                </td>
                                <td className="px-4 py-2 text-right tabular-nums text-slate-600">
                                  {fmtMT(t.total_lbm_emissions)}
                                </td>
                                <td className="px-4 py-2 text-right tabular-nums text-slate-600">
                                  {fmt(t.total_records)}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={awsData!.trends.slice().reverse()}>
                          <CartesianGrid stroke="#e2e8f0" vertical={false} />
                          <XAxis
                            dataKey="metric_month"
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            axisLine={{ stroke: "#e2e8f0" }}
                            tickLine={false}
                            tickFormatter={(val) =>
                              new Date(val).toLocaleDateString("en-US", {
                                month: "short",
                                year: "2-digit",
                              })
                            }
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: "#64748b" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<ChartTooltip />} />
                          <Line
                            type="monotone"
                            dataKey="total_mbm_emissions"
                            name="MBM (mtCO₂e)"
                            stroke="#16a34a"
                            strokeWidth={2}
                            dot={{ r: 3, fill: "#16a34a" }}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="total_lbm_emissions"
                            name="LBM (mtCO₂e)"
                            stroke="#64748b"
                            strokeWidth={2}
                            dot={{ r: 3, fill: "#64748b" }}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Top Services and Regions Tables */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-lg border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-6 py-4">
                      <h3 className="text-base font-semibold tracking-tight text-slate-900">
                        Top services
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">Market-based emissions by AWS service</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                            <th className="px-6 py-2.5 text-left font-medium">Service</th>
                            <th className="px-6 py-2.5 text-right font-medium">Records</th>
                            <th className="px-6 py-2.5 text-right font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {awsData!.topServices.slice(0, 6).map((svc) => (
                            <tr key={svc.product_code} className="hover:bg-slate-50">
                              <td className="px-6 py-2.5 font-medium text-slate-900">
                                {svc.product_code}
                              </td>
                              <td className="px-6 py-2.5 text-right tabular-nums text-slate-600">
                                {fmt(svc.record_count)}
                              </td>
                              <td className="px-6 py-2.5 text-right tabular-nums font-medium text-slate-900">
                                {fmtMT(svc.total_emissions)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white">
                    <div className="border-b border-slate-200 px-6 py-4">
                      <h3 className="text-base font-semibold tracking-tight text-slate-900">
                        Top regions
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">Market-based emissions by AWS region</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                            <th className="px-6 py-2.5 text-left font-medium">Region</th>
                            <th className="px-6 py-2.5 text-right font-medium">Records</th>
                            <th className="px-6 py-2.5 text-right font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {awsData!.topRegions.slice(0, 6).map((reg) => (
                            <tr key={reg.location} className="hover:bg-slate-50">
                              <td className="px-6 py-2.5 font-medium text-slate-900">
                                {reg.location}
                              </td>
                              <td className="px-6 py-2.5 text-right tabular-nums text-slate-600">
                                {fmt(reg.record_count)}
                              </td>
                              <td className="px-6 py-2.5 text-right tabular-nums font-medium text-slate-900">
                                {fmtMT(reg.total_emissions)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* AWS Recommendations */}
                {awsData!.recommendations.length > 0 && (
                  <div className="rounded-lg border border-slate-200 bg-white">
                    <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                      <div>
                        <h3 className="text-base font-semibold tracking-tight text-slate-900">
                          AWS optimization recommendations
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Actions based on your uploaded AWS footprint
                        </p>
                      </div>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {awsData!.recommendations.length}{" "}
                        {awsData!.recommendations.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {awsData!.recommendations.slice(0, 5).map((rec) => (
                        <div key={rec.id} className="p-6">
                          <div className="flex flex-wrap items-center gap-2">
                            <PriorityBadge priority={rec.priority} />
                            <span className="text-xs text-slate-500">
                              {rec.category.replace(/_/g, " ")}
                            </span>
                            {rec.related_service && (
                              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                                {rec.related_service}
                              </span>
                            )}
                            {rec.related_region && (
                              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
                                {rec.related_region}
                              </span>
                            )}
                          </div>
                          <h4 className="mt-2 text-base font-semibold text-slate-900">{rec.title}</h4>
                          <p className="mt-1 max-w-2xl text-sm text-slate-600">{rec.description}</p>
                          {Array.isArray(rec.action_items) && rec.action_items.length > 0 && (
                            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
                              {rec.action_items.map((item, idx) => (
                                <li key={idx}>{item}</li>
                              ))}
                            </ul>
                          )}
                          <p className="mt-3 text-xs font-medium text-green-700">
                            Potential savings: {fmtMT(rec.potential_co2_reduction)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
