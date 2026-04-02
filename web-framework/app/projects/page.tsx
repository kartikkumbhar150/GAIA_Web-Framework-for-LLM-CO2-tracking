"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf, LayoutDashboard, FileText, Settings, Sparkles, LogOut,
  Cloud, FolderOpen, Plus, Activity, Zap, TrendingDown, Target,
  AlertTriangle, CheckCircle, X, Code, ArrowRight, ChevronRight,
  Gauge, Lock, BarChart2, Edit2, Trash2, ExternalLink, Copy
} from "lucide-react";

interface User { name: string; email: string }

interface Project {
  id: string;
  name: string;
  description: string | null;
  co2_budget_grams: number | null;
  token_budget: number | null;
  alert_threshold_pct: number;
  api_key: string | null;
  total_prompts: number;
  total_co2_grams: number;
  total_tokens: number;
  combined_co2_grams: number;
  external_co2_grams: number;
  budget_used_pct: number | null;
  token_used_pct: number | null;
  status: string;
  created_at: string;
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const stagger = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const fmtCO2 = (g: number) => g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g.toFixed(2)} g`;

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
            <Icon className="size-4" />
            {label}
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

/* ─── Create Project Modal ──────────────────────────────── */

function CreateProjectModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [co2Budget, setCo2Budget] = useState("");
  const [tokenBudget, setTokenBudget] = useState("");
  const [threshold, setThreshold] = useState("80");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name, description: description || null,
          co2_budget_grams: co2Budget ? parseFloat(co2Budget) : null,
          token_budget: tokenBudget ? parseInt(tokenBudget) : null,
          alert_threshold_pct: parseInt(threshold),
        }),
      });

      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }

      setName(""); setDescription(""); setCo2Budget(""); setTokenBudget("");
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-green-100 overflow-hidden"
      >
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 px-6 py-5 border-b border-green-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
              <Plus className="size-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900">New Project</h3>
              <p className="text-xs text-gray-500">Set up CO₂ tracking for a project</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-green-100 rounded-lg transition-colors">
            <X className="size-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Project Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-4 py-3 bg-green-50/50 border border-green-200 rounded-xl text-sm font-medium placeholder:text-gray-400"
              placeholder="e.g., BERT Fine-tuning Pipeline" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-green-50/50 border border-green-200 rounded-xl text-sm resize-none h-20 placeholder:text-gray-400"
              placeholder="Brief description of the project..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">CO₂ Budget (grams)</label>
              <input type="number" value={co2Budget} onChange={(e) => setCo2Budget(e.target.value)}
                className="w-full px-4 py-3 bg-green-50/50 border border-green-200 rounded-xl text-sm placeholder:text-gray-400"
                placeholder="e.g., 1000" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Token Limit</label>
              <input type="number" value={tokenBudget} onChange={(e) => setTokenBudget(e.target.value)}
                className="w-full px-4 py-3 bg-green-50/50 border border-green-200 rounded-xl text-sm placeholder:text-gray-400"
                placeholder="e.g., 100000" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Alert at (% of budget)</label>
            <div className="flex gap-2">
              {["60", "70", "80", "90"].map((v) => (
                <button key={v} type="button" onClick={() => setThreshold(v)}
                  className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                    threshold === v
                      ? "bg-green-600 text-white shadow-sm"
                      : "bg-green-50 text-gray-700 border border-green-100 hover:bg-green-100"
                  }`}>{v}%</button>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 font-medium">{error}</div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3.5 btn-primary text-sm flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <span className="animate-spin size-4 border-2 border-white/30 border-t-white rounded-full" /> : <Plus className="size-4" />}
            {loading ? "Creating..." : "Create Project"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

/* ─── Status Badge ──────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const conf = {
    healthy: { bg: "bg-green-100", text: "text-green-700", icon: CheckCircle, label: "Healthy" },
    warning: { bg: "bg-amber-100", text: "text-amber-700", icon: AlertTriangle, label: "Near Limit" },
    exceeded: { bg: "bg-red-100", text: "text-red-700", icon: AlertTriangle, label: "Exceeded" },
    unlimited: { bg: "bg-blue-100", text: "text-blue-700", icon: Activity, label: "No Limit" },
  }[status] ?? { bg: "bg-gray-100", text: "text-gray-700", icon: Activity, label: status };
  const Icon = conf.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${conf.bg} ${conf.text}`}>
      <Icon className="size-3" /> {conf.label}
    </span>
  );
}

/* ─── Budget Gauge ──────────────────────────────────────── */

function BudgetGauge({ pct, size = 48 }: { pct: number | null; size?: number }) {
  if (pct === null) return <span className="text-xs text-gray-400 font-medium">No limit</span>;
  const color = pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#22c55e";
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(pct, 100) / 100) * c;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={4} fill="none" className="stroke-green-100" />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={4} fill="none" stroke={color}
          strokeDasharray={c} strokeDashoffset={c - dash} strokeLinecap="round"
          className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xs font-bold" style={{ color }}>{Math.round(pct)}%</span>
      </div>
    </div>
  );
}

/* ═══ MAIN PAGE ══════════════════════════════════════════ */

export default function ProjectsPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchAll = async () => {
    try {
      const [uRes, pRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch("/api/projects"),
      ]);
      if (uRes.ok) { const u = await uRes.json(); if (!u.error) setUser(u); }
      if (pRes.ok) { const p = await pRes.json(); if (p.success) setProjects(p.projects); }
    } catch (e) {
      console.error("Fetch error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  const copyApiKey = (key: string) => {
    navigator.clipboard.writeText(key);
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-green-50">
      <div className="text-center">
        <div className="w-14 h-14 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="mt-4 text-gray-500 font-medium">Loading projects...</p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-green-50/30 overflow-hidden font-sans">
      <Sidebar user={user} onSignOut={handleSignOut} />

      <main className="flex-1 overflow-auto">
        <div className="p-7 max-w-[1340px] mx-auto space-y-7">

          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <div className="size-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                  <FolderOpen className="size-5 text-white" />
                </div>
                Projects
              </h1>
              <p className="text-sm text-gray-500 mt-1">Organize and track CO₂ emissions at the project level</p>
            </div>
            <button onClick={() => setModalOpen(true)}
              className="btn-primary text-sm flex items-center gap-2 px-6 py-3">
              <Plus className="size-4" /> New Project
            </button>
          </div>

          {/* Projects Grid */}
          {projects.length === 0 ? (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-2xl p-16 text-center border-2 border-dashed border-green-200">
              <div className="inline-flex p-6 bg-green-100 rounded-3xl mb-6">
                <FolderOpen className="size-14 text-green-500" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No projects yet</h3>
              <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
                Create your first project to start tracking CO₂ emissions per ML pipeline, app, or team.
              </p>
              <button onClick={() => setModalOpen(true)} className="btn-primary text-sm px-8 py-3 inline-flex items-center gap-2">
                <Plus className="size-4" /> Create First Project
              </button>
            </motion.div>
          ) : (
            <motion.div initial="hidden" animate="visible" variants={stagger} className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((p) => (
                <motion.div key={p.id} variants={fadeUp}
                  className="glass-card rounded-2xl overflow-hidden group cursor-pointer"
                  onClick={() => router.push(`/projects/${p.id}`)}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-gray-900 truncate group-hover:text-green-700 transition-colors">{p.name}</h3>
                        {p.description && <p className="text-xs text-gray-500 mt-1 truncate">{p.description}</p>}
                      </div>
                      <StatusBadge status={p.status} />
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-5">
                      <div className="text-center">
                        <div className="text-xl font-bold text-gray-900">{p.total_prompts.toLocaleString()}</div>
                        <div className="text-xs text-gray-500">Prompts</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-green-600">{fmtCO2(p.combined_co2_grams)}</div>
                        <div className="text-xs text-gray-500">CO₂ Total</div>
                      </div>
                      <div className="text-center">
                        <BudgetGauge pct={p.budget_used_pct} />
                        <div className="text-xs text-gray-500 mt-0.5">Budget</div>
                      </div>
                    </div>

                    {/* Budget bar */}
                    {p.co2_budget_grams && (
                      <div className="mb-4">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-gray-500">CO₂ Budget</span>
                          <span className="font-semibold text-gray-700">{fmtCO2(p.combined_co2_grams)} / {fmtCO2(p.co2_budget_grams)}</span>
                        </div>
                        <div className="w-full h-2 bg-green-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-1000 ${
                            (p.budget_used_pct ?? 0) >= 100 ? "bg-red-500" :
                            (p.budget_used_pct ?? 0) >= 80 ? "bg-amber-500" : "bg-gradient-to-r from-green-400 to-emerald-500"
                          }`} style={{ width: `${Math.min(100, p.budget_used_pct ?? 0)}%` }} />
                        </div>
                      </div>
                    )}

                    {/* External emissions indicator */}
                    {p.external_co2_grams > 0 && (
                      <div className="flex items-center gap-2 text-xs text-blue-600 bg-blue-50 rounded-lg px-3 py-2 mb-4">
                        <Code className="size-3.5" />
                        <span className="font-medium">{fmtCO2(p.external_co2_grams)} from SDK/training</span>
                      </div>
                    )}
                  </div>

                  <div className="px-6 py-3 bg-green-50/50 border-t border-green-100 flex items-center justify-between">
                    <span className="text-xs text-gray-400">
                      Created {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    <ChevronRight className="size-4 text-gray-400 group-hover:text-green-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </main>

      <AnimatePresence>
        {modalOpen && <CreateProjectModal open={modalOpen} onClose={() => setModalOpen(false)} onCreated={fetchAll} />}
      </AnimatePresence>
    </div>
  );
}
