"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Copy, Check, Eye, EyeOff } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { AppShell, AppShellUser } from "@/components/AppShell";

const fmtCO2 = (g: number) =>
  g >= 1000 ? `${(g / 1000).toFixed(2)} kg CO₂` : `${g.toFixed(2)} g CO₂`;

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params?.id as string;

  const [user, setUser] = useState<AppShellUser | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "integrate">("overview");
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTimeTable, setShowTimeTable] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [uRes, pRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch(`/api/projects/${projectId}`),
        ]);
        if (uRes.ok) {
          const u = await uRes.json();
          if (!u.error) setUser(u);
        }
        if (pRes.ok) {
          const d = await pRes.json();
          if (d.success) setData(d);
        }
      } catch (e) {
        console.error("Failed to load project:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [projectId]);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  const copyKey = () => {
    if (data?.project?.api_key) {
      navigator.clipboard.writeText(data.project.api_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <AppShell user={user} onSignOut={handleSignOut} title="Project">
        <p className="text-sm text-slate-600">Loading project…</p>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell user={user} onSignOut={handleSignOut} title="Project not found">
        <div className="rounded-lg border border-slate-200 bg-white p-6">
          <p className="text-sm text-slate-600">
            This project does not exist or you do not have access to it.
          </p>
          <div className="mt-4">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              <ArrowLeft className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>Back to projects</span>
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const { project, analytics } = data;
  const { summary, external, timeSeries, models } = analytics;

  const tokenUsedPct = project.token_budget
    ? Math.min(100, (summary.total_tokens / project.token_budget) * 100)
    : null;

  const co2BarColor =
    (summary.budget_used_pct ?? 0) >= 100
      ? "bg-red-700"
      : (summary.budget_used_pct ?? 0) >= (project.alert_threshold_pct || 80)
        ? "bg-amber-700"
        : "bg-green-700";

  const tokenBarColor =
    (tokenUsedPct ?? 0) >= 100
      ? "bg-red-700"
      : (tokenUsedPct ?? 0) >= (project.alert_threshold_pct || 80)
        ? "bg-amber-700"
        : "bg-green-700";

  const actions = (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
      >
        <ArrowLeft className="h-4 w-4 text-slate-500" aria-hidden="true" />
        <span>All projects</span>
      </Link>
      <div className="inline-flex rounded-md border border-slate-300 bg-white" role="tablist" aria-label="Project view">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => setActiveTab("overview")}
          className={`px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
            activeTab === "overview"
              ? "bg-slate-100 text-slate-900"
              : "bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "integrate"}
          onClick={() => setActiveTab("integrate")}
          className={`border-l border-slate-300 px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
            activeTab === "integrate"
              ? "bg-slate-100 text-slate-900"
              : "bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          }`}
        >
          Integrate
        </button>
      </div>
    </div>
  );

  return (
    <AppShell
      user={user}
      onSignOut={handleSignOut}
      title={project.name}
      description={project.description || "Project emissions, budgets, and SDK integration."}
      actions={actions}
    >
      {activeTab === "overview" ? (
        <>
          {/* KPI Stats */}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <dt className="text-xs text-slate-500">Prompts</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {summary.total_prompts.toLocaleString()}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <dt className="text-xs text-slate-500">LLM CO₂</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {fmtCO2(summary.total_co2_grams)}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <dt className="text-xs text-slate-500">SDK CO₂</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {fmtCO2(external.total_co2_grams)}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <dt className="text-xs text-slate-500">Combined CO₂</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-green-700">
                {fmtCO2(summary.combined_co2_grams)}
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <dt className="text-xs text-slate-500">Tokens used</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                {summary.total_tokens.toLocaleString()} tokens
              </dd>
            </div>
          </dl>

          {/* Budget Status */}
          {(project.co2_budget_grams || project.token_budget) && (
            <section className="rounded-lg border border-slate-200 bg-white p-6">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">Budget status</h2>
              <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                {project.co2_budget_grams && (
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900">CO₂ budget</span>
                      <span className="tabular-nums text-slate-600">
                        {fmtCO2(summary.combined_co2_grams)} / {fmtCO2(project.co2_budget_grams)} (
                        {Math.round(summary.budget_used_pct ?? 0)}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-sm bg-slate-100">
                      <div
                        className={`h-full rounded-sm ${co2BarColor}`}
                        style={{ width: `${Math.min(100, summary.budget_used_pct ?? 0)}%` }}
                      />
                    </div>
                    {summary.remaining_budget_grams !== null && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        {fmtCO2(summary.remaining_budget_grams)} remaining
                      </p>
                    )}
                  </div>
                )}

                {project.token_budget && tokenUsedPct !== null && (
                  <div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-900">Token budget</span>
                      <span className="tabular-nums text-slate-600">
                        {summary.total_tokens.toLocaleString()} /{" "}
                        {project.token_budget.toLocaleString()} tokens ({Math.round(tokenUsedPct)}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-sm bg-slate-100">
                      <div
                        className={`h-full rounded-sm ${tokenBarColor}`}
                        style={{ width: `${Math.min(100, tokenUsedPct)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Time Series & Models */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-6">
              <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-slate-900">
                    CO₂ over time (30 days)
                  </h3>
                  <p className="text-xs text-slate-500">Daily LLM emissions in g CO₂</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowTimeTable((v) => !v)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                >
                  {showTimeTable ? "Show chart" : "Show table"}
                </button>
              </div>

              {timeSeries.length === 0 ? (
                <p className="text-sm text-slate-500">No prompt data recorded in the last 30 days.</p>
              ) : showTimeTable ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                        <th className="px-3 py-2 text-left font-medium">Date</th>
                        <th className="px-3 py-2 text-right font-medium">Prompts</th>
                        <th className="px-3 py-2 text-right font-medium">CO₂</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {timeSeries.map((row: any) => (
                        <tr key={row.date}>
                          <td className="px-3 py-2 text-slate-900">{row.date}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                            {row.prompts}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-medium text-slate-900">
                            {Number(row.co2_grams).toFixed(3)} g CO₂
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={timeSeries}>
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
                      <Tooltip
                        formatter={(v: unknown) => {
                          const n = Number(v);
                          return [`${Number.isNaN(n) ? "0.000" : n.toFixed(3)} g CO₂`, "Emissions"];
                        }}
                      />
                      <Bar
                        dataKey="co2_grams"
                        fill="#16a34a"
                        radius={[3, 3, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="text-base font-semibold tracking-tight text-slate-900">
                  CO₂ by model
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">Breakdown across models in this project</p>
              </div>
              {models.length === 0 ? (
                <p className="px-6 py-6 text-sm text-slate-500">No model data recorded yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                        <th className="px-6 py-2.5 text-left font-medium">Model</th>
                        <th className="px-6 py-2.5 text-right font-medium">Prompts</th>
                        <th className="px-6 py-2.5 text-right font-medium">Avg CO₂</th>
                        <th className="px-6 py-2.5 text-right font-medium">Total CO₂</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {models.map((m: any, i: number) => (
                        <tr key={`${m.model}-${i}`} className="hover:bg-slate-50">
                          <td className="px-6 py-2.5 font-medium text-slate-900">{m.model}</td>
                          <td className="px-6 py-2.5 text-right tabular-nums text-slate-700">
                            {m.count}
                          </td>
                          <td className="px-6 py-2.5 text-right tabular-nums text-slate-700">
                            {fmtCO2(Number(m.avg_co2))}
                          </td>
                          <td className="px-6 py-2.5 text-right tabular-nums font-medium text-slate-900">
                            {fmtCO2(Number(m.total_co2))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>

          {/* External SDK Emissions */}
          {external.total_entries > 0 && (
            <section className="space-y-4 border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                External SDK emissions
              </h2>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Submissions</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {external.total_entries}
                  </dd>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Total CO₂</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-green-700">
                    {fmtCO2(external.total_co2_grams)}
                  </dd>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Energy consumed</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {Number(external.total_energy_kwh).toFixed(4)} kWh
                  </dd>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Compute time</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {external.total_duration_hours ?? 0} hours
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </>
      ) : (
        <>
          {/* API Key */}
          <section className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Project API key</h2>
            <p className="mt-1 text-xs text-slate-500">
              Include this key in the Authorization header when sending SDK or API ingestion events.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900">
                {apiKeyVisible ? project.api_key : "gaia_" + "•".repeat(40)}
              </div>
              <button
                type="button"
                onClick={() => setApiKeyVisible(!apiKeyVisible)}
                aria-label={apiKeyVisible ? "Hide API key" : "Reveal API key"}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                {apiKeyVisible ? (
                  <>
                    <EyeOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Reveal</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={copyKey}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-700" aria-hidden="true" />
                    <span className="text-green-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <span>Copy key</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* Code Snippets */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className="border-b border-slate-800 px-4 py-3 text-xs font-medium text-slate-300">
                CodeCarbon — ML training
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                {`pip install codecarbon requests

from codecarbon import EmissionsTracker
import requests

tracker = EmissionsTracker(project_name="${project.name}")
tracker.start()

model.train(train_loader, epochs=10)
emissions = tracker.stop()  # kg CO2

requests.post(
    "https://your-domain.com/api/projects/${projectId}/ingest",
    headers={"Authorization": "Bearer ${project.api_key || "YOUR_API_KEY"}"},
    json={
        "source": "codecarbon",
        "framework": "pytorch",
        "model_name": "bert-base",
        "energy_kwh": tracker._total_energy.kWh,
        "co2_grams": emissions * 1000,
        "duration_seconds": tracker._duration,
    },
)`}
              </pre>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
              <div className="border-b border-slate-800 px-4 py-3 text-xs font-medium text-slate-300">
                EcoLogits — LLM inference
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                {`pip install ecologits requests

from ecologits import EcoLogits
from openai import OpenAI
import requests

EcoLogits.init(providers=["openai"])
client = OpenAI()

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Explain transformers"}],
)

if hasattr(response, "impacts"):
    requests.post(
        "https://your-domain.com/api/projects/${projectId}/ingest",
        headers={"Authorization": "Bearer ${project.api_key || "YOUR_API_KEY"}"},
        json={
            "source": "ecologits",
            "framework": "openai",
            "model_name": "gpt-4o",
            "energy_kwh": response.impacts.energy.value / 1000,
            "co2_grams": response.impacts.gwp.value,
        },
    )`}
              </pre>
            </div>
          </section>

          {/* Direct API cURL */}
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
            <div className="border-b border-slate-800 px-4 py-3 text-xs font-medium text-slate-300">
              Direct API — cURL
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
              {`curl -X POST https://your-domain.com/api/projects/${projectId}/ingest \\
  -H "Authorization: Bearer ${project.api_key || "YOUR_API_KEY"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "source": "manual",
    "model_name": "custom-model-v1",
    "energy_kwh": 0.0042,
    "co2_grams": 1.89,
    "duration_seconds": 3600,
    "framework": "tensorflow",
    "metadata": {"gpu": "A100", "batch_size": 32}
  }'`}
            </pre>
          </section>

          {/* API Reference Table */}
          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold tracking-tight text-slate-900">API reference</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
                    <th className="px-6 py-3 text-left font-medium">Field</th>
                    <th className="px-6 py-3 text-left font-medium">Type</th>
                    <th className="px-6 py-3 text-left font-medium">Required</th>
                    <th className="px-6 py-3 text-left font-medium">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {[
                    ["energy_kwh", "number", "Required", "Energy consumed in kilowatt-hours"],
                    ["co2_grams", "number", "Required", "CO₂ emitted in grams"],
                    ["source", "string", "Optional", "codecarbon, ecologits, or manual"],
                    ["framework", "string", "Optional", "pytorch, tensorflow, openai, etc."],
                    ["model_name", "string", "Optional", "Name of the model"],
                    ["duration_seconds", "number", "Optional", "Training duration in seconds"],
                    ["cpu_power_w", "number", "Optional", "Average CPU power in watts"],
                    ["gpu_power_w", "number", "Optional", "Average GPU power in watts"],
                    ["metadata", "object", "Optional", "Additional JSON fields"],
                  ].map(([field, type, req, desc]) => (
                    <tr key={field} className="hover:bg-slate-50">
                      <td className="px-6 py-2.5 font-mono text-xs font-medium text-slate-900">
                        {field}
                      </td>
                      <td className="px-6 py-2.5 text-slate-600">{type}</td>
                      <td className="px-6 py-2.5">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium ${
                            req === "Required"
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-slate-200 bg-slate-100 text-slate-700"
                          }`}
                        >
                          {req}
                        </span>
                      </td>
                      <td className="px-6 py-2.5 text-slate-600">{desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </AppShell>
  );
}
