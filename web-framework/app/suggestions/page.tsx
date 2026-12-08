"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Database, Cpu, Cloud, Box, Zap, Leaf, MapPin, Clock } from "lucide-react";
import { AppShell, AppShellUser } from "@/components/AppShell";

interface OptimizationRequest {
  workload: string;
  priority: string;
  region?: string;
  duration_hours: number;
}

interface Recommendation {
  region: string;
  zone: string;
  instance_type: string;
  carbon_intensity_gco2_kwh: number;
  renewable_percentage: number | null;
  estimated_co2_emissions_kg: number;
  estimated_co2_emissions_g: number;
  power_consumption_kwh: number;
  duration_hours: number;
  optimal_time_window: {
    start_time: string;
    end_time: string;
    avg_carbon_intensity: number;
    duration_hours: number;
  } | null;
  is_carbon_estimate: boolean;
}

interface ApiResponse {
  status: string;
  request_id: string;
  recommendation: {
    workload_type: string;
    priority: string;
    timestamp: string;
    recommendations: Recommendation[];
    carbon_savings: {
      potential_savings_kg: number;
      potential_savings_percentage: number;
      comparison: string;
    };
    service_optimizations: string[];
    metadata: {
      total_regions_analyzed: number;
      duration_hours: number;
      api_data_freshness: string;
    };
  };
}

const WORKLOAD_OPTIONS = [
  { value: "training", label: "ML training", icon: Database, description: "GPU model training" },
  { value: "inference", label: "ML inference", icon: Cpu, description: "Real-time predictions" },
  { value: "general", label: "General compute", icon: Cloud, description: "Web apps and APIs" },
  { value: "database", label: "Database", icon: Database, description: "Storage and queries" },
  { value: "containers", label: "Containers", icon: Box, description: "Kubernetes and Docker" },
  { value: "serverless", label: "Serverless", icon: Zap, description: "Lambda functions" },
];

const PRIORITY_OPTIONS = [
  { value: "carbon", label: "Carbon first" },
  { value: "performance", label: "Performance" },
  { value: "balanced", label: "Balanced" },
];

export default function Suggestions() {
  const router = useRouter();
  const [user, setUser] = useState<AppShellUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ApiResponse | null>(null);

  const [workload, setWorkload] = useState("training");
  const [priority, setPriority] = useState("carbon");
  const [region, setRegion] = useState("");
  const [durationHours, setDurationHours] = useState("24");
  const [durationError, setDurationError] = useState("");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch("/api/dashboard");
        if (res.ok) {
          const data = await res.json();
          if (!data.error) setUser(data);
        }
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    };
    fetchUser();
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
  };

  function validateDuration(val: string): string {
    const n = Number(val);
    if (!val.trim() || Number.isNaN(n)) return "Enter a duration in hours.";
    if (n < 1 || n > 8760) return "Enter a duration between 1 and 8,760 hours.";
    return "";
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dErr = validateDuration(durationHours);
    setDurationError(dErr);
    if (dErr) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const requestBody: OptimizationRequest = {
        workload,
        priority,
        duration_hours: parseFloat(durationHours),
      };
      if (region) requestBody.region = region;

      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message ||
            errorData.error ||
            "Optimization request failed. Check the optimization API and try again."
        );
      }

      const data: ApiResponse = await response.json();
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach the optimization service. Ensure the Flask optimization server is running and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });

  const selectedWorkload = WORKLOAD_OPTIONS.find((w) => w.value === workload);
  const selectedPriority = PRIORITY_OPTIONS.find((p) => p.value === priority);

  return (
    <AppShell
      user={user}
      onSignOut={handleSignOut}
      title="Optimization"
      description="Compare cloud regions and time windows to lower workload emissions."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Configuration Form */}
        <div className="space-y-4 lg:col-span-1">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-5 rounded-lg border border-slate-200 bg-white p-6"
          >
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              Configure workload
            </h2>

            <div>
              <span className="block text-sm font-medium text-slate-900">Workload type</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {WORKLOAD_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = workload === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setWorkload(option.value)}
                      aria-pressed={active}
                      className={`rounded-md border p-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
                        active
                          ? "border-slate-900 bg-slate-100 text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? "text-slate-900" : "text-slate-500"}`}
                        aria-hidden="true"
                      />
                      <div className="mt-1.5 text-xs font-semibold text-slate-900">
                        {option.label}
                      </div>
                      <div className="text-xs text-slate-500">{option.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-slate-900">Priority</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {PRIORITY_OPTIONS.map((p) => {
                  const active = priority === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setPriority(p.value)}
                      aria-pressed={active}
                      className={`rounded-md border px-2.5 py-2 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 ${
                        active
                          ? "border-slate-900 bg-slate-100 text-slate-900"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="opt-duration" className="block text-sm font-medium text-slate-900">
                Duration (hours)
              </label>
              <input
                id="opt-duration"
                type="number"
                min="1"
                max="8760"
                value={durationHours}
                onChange={(e) => {
                  setDurationHours(e.target.value);
                  if (durationError) setDurationError(validateDuration(e.target.value));
                }}
                onBlur={(e) => setDurationError(validateDuration(e.target.value))}
                aria-invalid={Boolean(durationError)}
                aria-describedby={durationError ? "opt-duration-error" : "opt-duration-hint"}
                className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              />
              {durationError ? (
                <p id="opt-duration-error" className="mt-1 text-xs text-red-700">
                  {durationError}
                </p>
              ) : (
                <p id="opt-duration-hint" className="mt-1 text-xs text-slate-500">
                  Between 1 and 8,760 hours.
                </p>
              )}
              <div className="mt-2 grid grid-cols-4 gap-2">
                {[1, 24, 168, 720].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => {
                      setDurationHours(hours.toString());
                      setDurationError("");
                    }}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
                  >
                    {hours} h
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="opt-region" className="block text-sm font-medium text-slate-900">
                Preferred region
              </label>
              <select
                id="opt-region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <option value="">Any region (recommended)</option>
                <option value="us-east-1">US East (N. Virginia)</option>
                <option value="us-west-2">US West (Oregon)</option>
                <option value="ca-central-1">Canada (Montreal)</option>
                <option value="eu-west-1">EU (Ireland)</option>
                <option value="eu-west-3">EU (Paris)</option>
                <option value="eu-central-1">EU (Frankfurt)</option>
                <option value="eu-north-1">EU (Stockholm)</option>
                <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
              </select>
              <p className="mt-1 text-xs text-slate-500">
                Leave unselected to search all supported regions.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {loading ? "Analyzing workload…" : "Analyze workload"}
            </button>
          </form>
        </div>

        {/* Results */}
        <div className="space-y-6 lg:col-span-2">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <p className="font-medium">Could not load recommendations</p>
              <p className="mt-1">{error}</p>
            </div>
          )}

          {loading && (
            <div className="rounded-lg border border-slate-200 bg-white p-8">
              <p className="text-sm text-slate-600">Analyzing grid carbon intensity and regions…</p>
            </div>
          )}

          {!result && !loading && !error && (
            <div className="rounded-lg border border-slate-200 bg-white p-8">
              <h2 className="text-base font-semibold tracking-tight text-slate-900">
                Region and schedule recommendations
              </h2>
              <p className="mt-1 max-w-xl text-sm text-slate-600">
                Select your workload type, priority, and duration, then run an analysis to compare emissions across cloud regions.
              </p>
            </div>
          )}

          {result && (
            <>
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Potential CO₂ savings</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-green-700">
                    {result.recommendation.carbon_savings.potential_savings_kg.toFixed(2)} kg CO₂
                  </dd>
                  <p className="mt-1 text-xs text-slate-500">
                    {result.recommendation.carbon_savings.comparison}
                  </p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Estimated reduction</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {result.recommendation.carbon_savings.potential_savings_percentage.toFixed(1)}%
                  </dd>
                  <p className="mt-1 text-xs text-slate-500">Compared with baseline region</p>
                </div>
                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <dt className="text-xs text-slate-500">Options analyzed</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                    {result.recommendation.recommendations.length}
                  </dd>
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedWorkload?.label} · {selectedPriority?.label}
                  </p>
                </div>
              </dl>

              <section className="rounded-lg border border-slate-200 bg-white">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Recommended regions
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Ranked by {selectedPriority?.label.toLowerCase()} for a{" "}
                    {result.recommendation.metadata.duration_hours} hour run
                  </p>
                </div>

                <div className="divide-y divide-slate-200">
                  {result.recommendation.recommendations.slice(0, 5).map((rec, idx) => (
                    <div key={`${rec.region}-${idx}`} className="p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-slate-500">#{idx + 1}</span>
                            <h3 className="text-base font-semibold text-slate-900">
                              {rec.instance_type}
                            </h3>
                            {idx === 0 && (
                              <span className="rounded-md border border-green-200 bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                                Best match
                              </span>
                            )}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                              {rec.region} ({rec.zone})
                            </span>
                            {rec.renewable_percentage !== null && (
                              <span className="inline-flex items-center gap-1 text-green-700">
                                <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
                                {rec.renewable_percentage}% renewable
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-left sm:text-right">
                          <div className="text-lg font-semibold tabular-nums text-slate-900">
                            {rec.estimated_co2_emissions_kg.toFixed(3)} kg CO₂
                          </div>
                          <div className="text-xs text-slate-500">Estimated emissions</div>
                        </div>
                      </div>

                      <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 text-sm sm:grid-cols-3">
                        <div>
                          <dt className="text-xs text-slate-500">Carbon intensity</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                            {rec.carbon_intensity_gco2_kwh} gCO₂/kWh
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500">Power consumption</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                            {rec.power_consumption_kwh.toFixed(1)} kWh
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-slate-500">Duration</dt>
                          <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                            {rec.duration_hours} hours
                          </dd>
                        </div>
                      </dl>

                      {rec.optimal_time_window && (
                        <div className="mt-3 flex items-start gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
                          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                          <span>
                            Optimal window:{" "}
                            <span className="font-medium text-slate-900">
                              {formatDate(rec.optimal_time_window.start_time)} to{" "}
                              {formatDate(rec.optimal_time_window.end_time)}
                            </span>{" "}
                            ({rec.optimal_time_window.avg_carbon_intensity.toFixed(1)} gCO₂/kWh avg)
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {result.recommendation.service_optimizations.length > 0 && (
                <section className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">
                    Additional optimization steps
                  </h2>
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
                    {result.recommendation.service_optimizations.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
