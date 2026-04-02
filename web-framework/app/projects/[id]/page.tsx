"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Leaf, LayoutDashboard, FolderOpen, Settings, Sparkles, LogOut,
  Cloud, Activity, Zap, TrendingDown, ArrowLeft, Code, Copy,
  CheckCircle2, AlertTriangle, BarChart2, Clock, Cpu,
  ExternalLink, Edit2, Trash2, X, Save, Eye, EyeOff,
  GitBranch, Terminal, BookOpen
} from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

interface User { name: string; email: string }

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const fmtCO2 = (g: number) => g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g.toFixed(2)} g`;
const PIE_COLORS = ["#22c55e", "#16a34a", "#15803d", "#166534", "#14532d", "#4ade80", "#86efac"];

/* ─── Sidebar ───────────────────────────────────────────── */
function Sidebar({ user, onSignOut }: { user: User | null; onSignOut: () => void }) {
  return (
    <aside className="w-60 bg-white border-r border-green-100 flex flex-col shrink-0">
      <div className="p-5 border-b border-green-100">
        <div className="flex items-center gap-2">
          <div className="size-9 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
            <Leaf className="size-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gradient tracking-tight">GAIA</span>
        </div>
        <p className="text-xs text-green-600 font-medium mt-1 ml-0.5">AI Carbon Intelligence</p>
      </div>
      <nav className="flex-1 p-3 space-y-0.5">
        {[
          { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
          { href: "/projects", icon: FolderOpen, label: "Projects", active: true },
          { href: "/aws-tracker", icon: Cloud, label: "AWS Analyzer" },
          { href: "/suggestions", icon: Sparkles, label: "AI Suggestions" },
          { href: "#", icon: Settings, label: "Settings" },
        ].map(({ href, icon: Icon, label, active }) => (
          <a key={label} href={href}
            className={`sidebar-link flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              active ? "sidebar-link-active bg-green-50 text-green-700" : "text-gray-500 hover:bg-green-50/50 hover:text-gray-800"
            }`}>
            <Icon className="size-4" /> {label}
          </a>
        ))}
      </nav>
      <div className="p-3 border-t border-green-100">
        <div className="flex items-center gap-2 mb-3">
          <div className="size-8 bg-green-100 rounded-full flex items-center justify-center text-green-700 font-bold text-sm">
            {user?.name?.charAt(0).toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-900 truncate">{user?.name ?? "..."}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email ?? ""}</p>
          </div>
        </div>
        <button onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
          <LogOut className="size-3" /> Sign Out
        </button>
      </div>
    </aside>
  );
}

/* ─── Budget Gauge (Large) ──────────────────────────────── */
function BudgetGauge({ pct, label, size = 120 }: { pct: number | null; label: string; size?: number }) {
  if (pct === null) return (
    <div className="text-center">
      <div className="text-sm text-gray-400 font-medium">No {label} limit set</div>
    </div>
  );
  const color = pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#22c55e";
  const r = (size - 16) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(pct, 100) / 100) * c;

  return (
    <div className="text-center">
      <div className="relative mx-auto" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={8} fill="none" className="stroke-green-100" />
          <motion.circle
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: c - dash }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            cx={size / 2} cy={size / 2} r={r} strokeWidth={8} fill="none" stroke={color}
            strokeDasharray={c} strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold" style={{ color }}>{Math.round(pct)}%</span>
          <span className="text-xs text-gray-500 font-medium">used</span>
        </div>
      </div>
      <div className="mt-2 text-sm font-semibold text-gray-700">{label}</div>
    </div>
  );
}

/* ═══ MAIN PROJECT DETAIL PAGE ═══════════════════════════ */

export default function ProjectDetailPage() {
  const router = useRouter();
  const params = useParams();
  const projectId = params?.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "integrate">("overview");
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [uRes, pRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch(`/api/projects/${projectId}`),
        ]);
        if (uRes.ok) { const u = await uRes.json(); if (!u.error) setUser(u); }
        if (pRes.ok) { const d = await pRes.json(); if (d.success) setData(d); }
      } catch (e) { console.error(e); }
      setLoading(false);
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

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-green-50">
      <div className="w-14 h-14 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!data) return (
    <div className="flex h-screen items-center justify-center bg-green-50">
      <div className="text-center">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Project Not Found</h2>
        <button onClick={() => router.push("/projects")} className="btn-primary text-sm px-6 py-2">
          Back to Projects
        </button>
      </div>
    </div>
  );

  const { project, analytics } = data;
  const { summary, external, timeSeries, models } = analytics;

  return (
    <div className="flex h-screen bg-green-50/30 overflow-hidden font-sans">
      <Sidebar user={user} onSignOut={handleSignOut} />

      <main className="flex-1 overflow-auto">
        <div className="p-7 max-w-[1340px] mx-auto space-y-6">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => router.push("/projects")}
                className="p-2 hover:bg-green-100 rounded-lg transition-colors">
                <ArrowLeft className="size-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                {project.description && <p className="text-sm text-gray-500 mt-0.5">{project.description}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setActiveTab("overview")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                  activeTab === "overview" ? "bg-green-600 text-white shadow-md" : "bg-white text-gray-600 border border-green-200 hover:bg-green-50"
                }`}>
                <BarChart2 className="size-4 inline mr-2" />Overview
              </button>
              <button onClick={() => setActiveTab("integrate")}
                className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                  activeTab === "integrate" ? "bg-green-600 text-white shadow-md" : "bg-white text-gray-600 border border-green-200 hover:bg-green-50"
                }`}>
                <Code className="size-4 inline mr-2" />Integrate
              </button>
            </div>
          </div>

          {activeTab === "overview" ? (
            <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-6">

              {/* KPI Cards */}
              <motion.div variants={fadeUp} className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: "Total Prompts", value: summary.total_prompts.toLocaleString(), icon: Activity, color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "CO₂ (LLM)", value: fmtCO2(summary.total_co2_grams), icon: TrendingDown, color: "text-green-600", bg: "bg-green-50" },
                  { label: "CO₂ (SDK)", value: fmtCO2(external.total_co2_grams), icon: Terminal, color: "text-purple-600", bg: "bg-purple-50" },
                  { label: "Combined CO₂", value: fmtCO2(summary.combined_co2_grams), icon: Zap, color: "text-emerald-600", bg: "bg-emerald-50" },
                  { label: "Tokens Used", value: summary.total_tokens.toLocaleString(), icon: Cpu, color: "text-amber-600", bg: "bg-amber-50" },
                ].map(({ label, value, icon: Icon, color, bg }, i) => (
                  <div key={i} className={`glass-card rounded-xl p-5 ${bg} border-none`}>
                    <Icon className={`size-5 ${color} mb-2`} />
                    <div className={`text-2xl font-extrabold ${color}`}>{value}</div>
                    <div className="text-xs text-gray-500 mt-1 font-medium">{label}</div>
                  </div>
                ))}
              </motion.div>

              {/* Budget Gauges */}
              {(project.co2_budget_grams || project.token_budget) && (
                <motion.div variants={fadeUp} className="glass-card rounded-2xl p-8">
                  <h3 className="text-sm font-semibold text-gray-900 mb-6 flex items-center gap-2 uppercase tracking-wide">
                    <AlertTriangle className="size-4 text-amber-500" /> Budget Status
                  </h3>
                  <div className="flex items-center justify-center gap-16">
                    <BudgetGauge pct={summary.budget_used_pct} label="CO₂ Budget" />
                    {project.token_budget && (
                      <BudgetGauge
                        pct={Math.min(100, (summary.total_tokens / project.token_budget) * 100)}
                        label="Token Budget"
                      />
                    )}
                    {summary.remaining_budget_grams !== null && (
                      <div className="text-center">
                        <div className="text-3xl font-extrabold text-green-600">{fmtCO2(summary.remaining_budget_grams)}</div>
                        <div className="text-sm text-gray-500 mt-1 font-medium">Remaining Budget</div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Time Series */}
                <motion.div variants={fadeUp} className="glass-card rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <TrendingDown className="size-4 text-green-600" /> CO₂ Over Time (30 days)
                  </h3>
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart data={timeSeries}>
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(5)} stroke="#bbf7d0" />
                      <YAxis tick={{ fontSize: 10 }} stroke="#bbf7d0" />
                      <Tooltip
                        contentStyle={{ background: "white", borderColor: "#dcfce7", borderRadius: "12px", fontSize: "12px" }}
                        formatter={(v: any) => { const n = Number(v); return [`${isNaN(n) ? "0.0000" : n.toFixed(4)} g`, "CO₂"]; }}
                      />
                      <Line type="monotone" dataKey="co2_grams" stroke="#22c55e" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </motion.div>

                {/* Model Breakdown Pie */}
                <motion.div variants={fadeUp} className="glass-card rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Cpu className="size-4 text-purple-600" /> CO₂ by Model
                  </h3>
                  {models.length > 0 ? (
                    <div className="flex items-center gap-6">
                      <ResponsiveContainer width="50%" height={200}>
                        <PieChart>
                          <Pie data={models} dataKey="total_co2" nameKey="model" cx="50%" cy="50%"
                            outerRadius={80} innerRadius={40} paddingAngle={3}>
                            {models.map((_: any, i: number) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(v: any) => { const n = Number(v); return `${isNaN(n) ? "0.0000" : n.toFixed(4)} g`; }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="space-y-2 flex-1">
                        {models.slice(0, 5).map((m: any, i: number) => (
                          <div key={i} className="flex items-center gap-2 text-xs">
                            <div className="size-3 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                            <span className="font-medium text-gray-700 flex-1 truncate">{m.model}</span>
                            <span className="text-gray-500">{fmtCO2(m.total_co2)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No model data yet</div>
                  )}
                </motion.div>
              </div>

              {/* External Emissions Summary */}
              {external.total_entries > 0 && (
                <motion.div variants={fadeUp} className="glass-card rounded-2xl p-6">
                  <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Terminal className="size-4 text-blue-600" /> External SDK Emissions
                  </h3>
                  <div className="grid grid-cols-4 gap-4">
                    <div className="bg-blue-50 rounded-xl p-4 text-center border border-blue-100">
                      <div className="text-2xl font-bold text-blue-700">{external.total_entries}</div>
                      <div className="text-xs text-gray-500 mt-1">Submissions</div>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 text-center border border-green-100">
                      <div className="text-2xl font-bold text-green-700">{fmtCO2(external.total_co2_grams)}</div>
                      <div className="text-xs text-gray-500 mt-1">Total CO₂</div>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4 text-center border border-purple-100">
                      <div className="text-2xl font-bold text-purple-700">{external.total_energy_kwh.toFixed(4)}</div>
                      <div className="text-xs text-gray-500 mt-1">kWh Energy</div>
                    </div>
                    <div className="bg-amber-50 rounded-xl p-4 text-center border border-amber-100">
                      <div className="text-2xl font-bold text-amber-700">{external.total_duration_hours}h</div>
                      <div className="text-xs text-gray-500 mt-1">Compute Time</div>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          ) : (
            /* ─── Integration Tab ─── */
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

              {/* API Key */}
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-1 flex items-center gap-2">
                  <GitBranch className="size-4 text-green-600" /> Project API Key
                </h3>
                <p className="text-xs text-gray-500 mb-4">Use this to authenticate SDK calls to this project</p>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-gray-900 text-green-400 font-mono text-sm px-4 py-3 rounded-xl overflow-hidden">
                    {apiKeyVisible ? project.api_key : "gaia_" + "•".repeat(40)}
                  </div>
                  <button onClick={() => setApiKeyVisible(!apiKeyVisible)}
                    className="p-3 bg-green-50 border border-green-200 rounded-xl hover:bg-green-100 transition-colors">
                    {apiKeyVisible ? <EyeOff className="size-5 text-gray-600" /> : <Eye className="size-5 text-gray-600" />}
                  </button>
                  <button onClick={copyKey}
                    className="p-3 bg-green-50 border border-green-200 rounded-xl hover:bg-green-100 transition-colors">
                    {copied ? <CheckCircle2 className="size-5 text-green-600" /> : <Copy className="size-5 text-gray-600" />}
                  </button>
                </div>
              </div>

              {/* Code Snippets */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* CodeCarbon */}
                <div className="glass-card rounded-2xl overflow-hidden">
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-4 border-b border-green-100 flex items-center gap-2">
                    <Terminal className="size-4 text-green-600" />
                    <h3 className="text-sm font-semibold text-gray-900">CodeCarbon — ML Training</h3>
                  </div>
                  <div className="bg-gray-900 p-5">
                    <pre className="text-sm font-mono text-green-300 overflow-x-auto leading-relaxed whitespace-pre">
{`pip install codecarbon requests

# train.py
from codecarbon import EmissionsTracker
import requests

tracker = EmissionsTracker(
    project_name="${project.name}"
)
tracker.start()

# === Your ML training code ===
model.train(train_loader, epochs=10)
# =============================

emissions = tracker.stop()  # kg CO₂

# Report to GAIA
requests.post(
    "https://your-domain.com/api/projects/${projectId}/ingest",
    headers={
        "Authorization": "Bearer ${project.api_key || 'YOUR_API_KEY'}"
    },
    json={
        "source": "codecarbon",
        "framework": "pytorch",
        "model_name": "bert-base",
        "energy_kwh": tracker._total_energy.kWh,
        "co2_grams": emissions * 1000,
        "duration_seconds": tracker._duration,
    }
)`}</pre>
                  </div>
                </div>

                {/* EcoLogits */}
                <div className="glass-card rounded-2xl overflow-hidden">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100/50 px-6 py-4 border-b border-blue-100 flex items-center gap-2">
                    <Code className="size-4 text-blue-600" />
                    <h3 className="text-sm font-semibold text-gray-900">EcoLogits — LLM Inference</h3>
                  </div>
                  <div className="bg-gray-900 p-5">
                    <pre className="text-sm font-mono text-blue-300 overflow-x-auto leading-relaxed whitespace-pre">
{`pip install ecologits requests

# inference.py
from ecologits import EcoLogits
from openai import OpenAI
import requests

EcoLogits.init(providers=["openai"])
client = OpenAI()

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user",
               "content": "Explain transformers"}]
)

# Auto-report to GAIA
if hasattr(response, 'impacts'):
    requests.post(
        "https://your-domain.com/api/projects/${projectId}/ingest",
        headers={
            "Authorization": "Bearer ${project.api_key || 'YOUR_API_KEY'}"
        },
        json={
            "source": "ecologits",
            "framework": "openai",
            "model_name": "gpt-4o",
            "energy_kwh": response.impacts.energy.value / 1000,
            "co2_grams": response.impacts.gwp.value,
        }
    )`}</pre>
                  </div>
                </div>
              </div>

              {/* cURL example */}
              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-amber-50 to-amber-100/50 px-6 py-4 border-b border-amber-100 flex items-center gap-2">
                  <Terminal className="size-4 text-amber-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Direct API — cURL</h3>
                </div>
                <div className="bg-gray-900 p-5">
                  <pre className="text-sm font-mono text-amber-300 overflow-x-auto leading-relaxed whitespace-pre">
{`curl -X POST https://your-domain.com/api/projects/${projectId}/ingest \\
  -H "Authorization: Bearer ${project.api_key || 'YOUR_API_KEY'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "source": "manual",
    "model_name": "custom-model-v1",
    "energy_kwh": 0.0042,
    "co2_grams": 1.89,
    "duration_seconds": 3600,
    "framework": "tensorflow",
    "metadata": {"gpu": "A100", "batch_size": 32}
  }'`}</pre>
                </div>
              </div>

              {/* Docs */}
              <div className="glass-card rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BookOpen className="size-4 text-green-600" /> API Reference
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-green-100">
                        <th className="text-left py-3 px-4 text-xs font-bold text-gray-500 uppercase">Field</th>
                        <th className="text-left py-3 px-4 text-xs font-bold text-gray-500 uppercase">Type</th>
                        <th className="text-left py-3 px-4 text-xs font-bold text-gray-500 uppercase">Required</th>
                        <th className="text-left py-3 px-4 text-xs font-bold text-gray-500 uppercase">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-green-50">
                      {[
                        ["energy_kwh", "number", "Yes", "Energy consumed in kilowatt-hours"],
                        ["co2_grams", "number", "Yes", "CO₂ emitted in grams"],
                        ["source", "string", "No", "codecarbon, ecologits, manual"],
                        ["framework", "string", "No", "pytorch, tensorflow, openai, etc."],
                        ["model_name", "string", "No", "Name of the model"],
                        ["duration_seconds", "number", "No", "Training duration"],
                        ["cpu_power_w", "number", "No", "Average CPU power"],
                        ["gpu_power_w", "number", "No", "Average GPU power"],
                        ["metadata", "object", "No", "Any additional JSON data"],
                      ].map(([field, type, req, desc]) => (
                        <tr key={field} className="hover:bg-green-50/50">
                          <td className="py-2.5 px-4 font-mono text-green-700 font-semibold">{field}</td>
                          <td className="py-2.5 px-4 text-gray-600">{type}</td>
                          <td className="py-2.5 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              req === "Yes" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-600"
                            }`}>{req}</span>
                          </td>
                          <td className="py-2.5 px-4 text-gray-600">{desc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
