"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X, ChevronRight } from "lucide-react";
import { AppShell, AppShellUser } from "@/components/AppShell";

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

const fmtCO2 = (g: number) =>
  g >= 1000 ? `${(g / 1000).toFixed(2)} kg CO₂` : `${g.toFixed(2)} g CO₂`;

function StatusBadge({ status }: { status: string }) {
  const conf = {
    healthy: {
      classes: "border-green-200 bg-green-50 text-green-700",
      label: "Healthy",
    },
    warning: {
      classes: "border-amber-200 bg-amber-50 text-amber-700",
      label: "Near limit",
    },
    exceeded: {
      classes: "border-red-200 bg-red-50 text-red-700",
      label: "Exceeded",
    },
    unlimited: {
      classes: "border-slate-200 bg-slate-100 text-slate-700",
      label: "No limit",
    },
  }[status] ?? {
    classes: "border-slate-200 bg-slate-100 text-slate-700",
    label: status,
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-medium ${conf.classes}`}
    >
      {conf.label}
    </span>
  );
}

function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [co2Budget, setCo2Budget] = useState("");
  const [tokenBudget, setTokenBudget] = useState("");
  const [threshold, setThreshold] = useState("80");
  const [nameError, setNameError] = useState("");
  const [co2Error, setCo2Error] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    nameInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      prevFocus?.focus();
    };
  }, [open, onClose]);

  function validateName(val: string) {
    if (!val.trim()) return "Enter a project name.";
    return "";
  }

  function validatePositive(val: string, label: string) {
    if (!val.trim()) return "";
    const num = Number(val);
    if (Number.isNaN(num) || num <= 0) return `Enter a positive number for ${label}.`;
    return "";
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateName(name);
    const cErr = validatePositive(co2Budget, "CO₂ budget");
    const tErr = validatePositive(tokenBudget, "token limit");
    setNameError(nErr);
    setCo2Error(cErr);
    setTokenError(tErr);
    setFormError("");
    if (nErr || cErr || tErr) return;

    setLoading(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null,
          co2_budget_grams: co2Budget ? parseFloat(co2Budget) : null,
          token_budget: tokenBudget ? parseInt(tokenBudget, 10) : null,
          alert_threshold_pct: parseInt(threshold, 10),
        }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Could not create project. Check the fields and try again.");
      }

      setName("");
      setDescription("");
      setCo2Budget("");
      setTokenBudget("");
      setThreshold("80");
      onCreated();
      onClose();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not create project. Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
    >
      <div className="fixed inset-0 bg-slate-900/40" onClick={onClose} />
      <div
        ref={dialogRef}
        className="relative z-10 w-full max-w-lg rounded-lg border border-slate-200 bg-white"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="create-project-title" className="text-lg font-semibold tracking-tight text-slate-900">
              Create project
            </h2>
            <p className="text-xs text-slate-500">
              Track LLM prompts and SDK runs under a shared carbon budget.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          <div>
            <label htmlFor="proj-name" className="block text-sm font-medium text-slate-900">
              Project name
            </label>
            <input
              ref={nameInputRef}
              id="proj-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError(validateName(e.target.value));
              }}
              onBlur={(e) => setNameError(validateName(e.target.value))}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "proj-name-error" : "proj-name-hint"}
              className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            />
            {nameError ? (
              <p id="proj-name-error" className="mt-1 text-xs text-red-700">
                {nameError}
              </p>
            ) : (
              <p id="proj-name-hint" className="mt-1 text-xs text-slate-500">
                For example, Support Assistant or OCR Pipeline.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-sm font-medium text-slate-900">
              Description
            </label>
            <textarea
              id="proj-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1.5 block w-full resize-none rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            />
            <p className="mt-1 text-xs text-slate-500">Optional summary of the workload or team.</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-co2" className="block text-sm font-medium text-slate-900">
                CO₂ budget (g CO₂)
              </label>
              <input
                id="proj-co2"
                type="number"
                min="1"
                value={co2Budget}
                onChange={(e) => {
                  setCo2Budget(e.target.value);
                  if (co2Error) setCo2Error(validatePositive(e.target.value, "CO₂ budget"));
                }}
                onBlur={(e) => setCo2Error(validatePositive(e.target.value, "CO₂ budget"))}
                aria-invalid={Boolean(co2Error)}
                className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              />
              {co2Error ? (
                <p className="mt-1 text-xs text-red-700">{co2Error}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Leave blank for no limit.</p>
              )}
            </div>

            <div>
              <label htmlFor="proj-tokens" className="block text-sm font-medium text-slate-900">
                Token limit (tokens)
              </label>
              <input
                id="proj-tokens"
                type="number"
                min="1"
                value={tokenBudget}
                onChange={(e) => {
                  setTokenBudget(e.target.value);
                  if (tokenError) setTokenError(validatePositive(e.target.value, "token limit"));
                }}
                onBlur={(e) => setTokenError(validatePositive(e.target.value, "token limit"))}
                aria-invalid={Boolean(tokenError)}
                className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              />
              {tokenError ? (
                <p className="mt-1 text-xs text-red-700">{tokenError}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Optional monthly token cap.</p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-900">Alert threshold</span>
            <p className="mt-0.5 text-xs text-slate-500">
              Mark project as near limit at this share of its CO₂ budget.
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {["60", "70", "80", "90"].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setThreshold(v)}
                  aria-pressed={threshold === v}
                  className={`rounded-md border px-3 py-1.5 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
                    threshold === v
                      ? "border-slate-900 bg-slate-100 text-slate-900"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {v}%
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {loading ? "Creating project…" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ProjectsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AppShellUser | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [createdNotice, setCreatedNotice] = useState(false);

  const fetchAll = async () => {
    try {
      const [uRes, pRes] = await Promise.all([
        fetch("/api/dashboard"),
        fetch("/api/projects"),
      ]);
      if (uRes.ok) {
        const u = await uRes.json();
        if (!u.error) setUser(u);
      }
      if (pRes.ok) {
        const p = await pRes.json();
        if (p.success) setProjects(p.projects);
      }
    } catch (e) {
      console.error("Failed to fetch projects:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  const handleCreated = () => {
    setCreatedNotice(true);
    fetchAll();
  };

  return (
    <AppShell
      user={user}
      onSignOut={handleSignOut}
      title="Projects"
      description="Organize LLM prompts and training runs by project with carbon and token budgets."
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create project</span>
        </button>
      }
    >
      {createdNotice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-md border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700"
        >
          <span>Project created</span>
          <button
            type="button"
            onClick={() => setCreatedNotice(false)}
            aria-label="Dismiss notice"
            className="rounded-md p-1 text-green-700 hover:bg-green-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-600">Loading projects…</p>
      ) : projects.length === 0 ? (
        <section className="rounded-lg border border-slate-200 bg-white p-8">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">No projects yet</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            Projects group LLM API calls and SDK emissions under dedicated API keys and CO₂ budgets.
          </p>
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create project</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const barColor =
              (p.budget_used_pct ?? 0) >= 100
                ? "bg-red-700"
                : (p.budget_used_pct ?? 0) >= (p.alert_threshold_pct || 80)
                  ? "bg-amber-700"
                  : "bg-green-700";

            return (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-6 hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-semibold text-slate-900">{p.name}</h2>
                      {p.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{p.description}</p>
                      )}
                    </div>
                    <StatusBadge status={p.status} />
                  </div>

                  <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
                    <div>
                      <dt className="text-xs text-slate-500">Prompts</dt>
                      <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">
                        {p.total_prompts.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Total CO₂</dt>
                      <dd className="mt-0.5 text-base font-semibold tabular-nums text-green-700">
                        {fmtCO2(p.combined_co2_grams)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-slate-500">Budget</dt>
                      <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">
                        {p.budget_used_pct !== null ? `${Math.round(p.budget_used_pct)}%` : "—"}
                      </dd>
                    </div>
                  </dl>

                  {p.co2_budget_grams && (
                    <div className="mt-4">
                      <div className="mb-1 flex items-center justify-between text-xs text-slate-600">
                        <span>CO₂ budget</span>
                        <span className="tabular-nums">
                          {fmtCO2(p.combined_co2_grams)} / {fmtCO2(p.co2_budget_grams)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-sm bg-slate-100">
                        <div
                          className={`h-full rounded-sm ${barColor}`}
                          style={{ width: `${Math.min(100, p.budget_used_pct ?? 0)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {p.external_co2_grams > 0 && (
                    <p className="mt-3 text-xs text-slate-500">
                      Includes {fmtCO2(p.external_co2_grams)} from SDK runs
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-500">
                  <span>Created {new Date(p.created_at).toLocaleDateString()}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                    Open <ChevronRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateProjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />
    </AppShell>
  );
}
