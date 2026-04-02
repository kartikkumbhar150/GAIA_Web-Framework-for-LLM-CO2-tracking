"use client";

import Link from "next/link";
import { Leaf, Mail, Lock, ArrowRight, Eye, EyeOff, Sparkles, CheckCircle2, Globe, TrendingDown } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";

const fadeUp = {
  hidden: { opacity: 0, y: 25 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();
    if (!res.ok) { setError(data.error || "Login failed"); setLoading(false); return; }
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-green-500 via-emerald-600 to-green-700 relative overflow-hidden">
        <div className="absolute inset-0 dot-pattern opacity-10" />
        <div className="absolute -bottom-20 -left-20 w-[500px] h-[500px] bg-green-400/20 rounded-full blur-3xl" />
        <div className="absolute -top-20 -right-20 w-[400px] h-[400px] bg-emerald-300/20 rounded-full blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 rounded-xl backdrop-blur-sm">
              <Leaf className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-white tracking-tight">GAIA</span>
          </div>

          <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-8">
            <motion.h2 variants={fadeUp} className="text-4xl font-extrabold text-white leading-tight">
              Track Your AI&apos;s<br />Carbon Footprint.
            </motion.h2>
            <motion.p variants={fadeUp} className="text-green-100 text-lg leading-relaxed max-w-md">
              Join thousands of developers building sustainable AI. Monitor emissions, set project budgets, and reduce your environmental impact.
            </motion.p>

            <motion.div variants={fadeUp} className="space-y-4">
              {[
                { icon: Globe, text: "Real-time carbon tracking across 24+ LLM models" },
                { icon: TrendingDown, text: "Project-level budgets with smart alerts" },
                { icon: Sparkles, text: "AI-powered optimization recommendations" },
              ].map(({ icon: Icon, text }, i) => (
                <div key={i} className="flex items-center gap-3 text-white/90">
                  <div className="p-2 bg-white/15 rounded-lg backdrop-blur-sm">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-medium">{text}</span>
                </div>
              ))}
            </motion.div>
          </motion.div>

          <div className="flex items-center gap-6 text-sm text-green-200">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Free forever</span>
            <span className="flex items-center gap-1.5"><Lock className="w-4 h-4" /> Privacy-first</span>
          </div>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 bg-gradient-to-b from-green-50 to-white">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex items-center justify-center gap-2 mb-8 lg:hidden">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-md">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gradient">GAIA</span>
          </div>

          <div className="glass-card rounded-2xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h2>
              <p className="text-gray-500 text-sm">Sign in to continue tracking your AI carbon footprint</p>
            </div>

            {/* OAuth */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button onClick={() => signIn("google", { callbackUrl: "/auth/oauth-callback" })}
                className="flex items-center justify-center gap-2 border-2 border-green-200 rounded-xl py-3 hover:bg-green-50 hover:border-green-300 transition-all font-medium text-gray-700 text-sm">
                <img src="/google.svg" className="w-5 h-5" alt="Google" /> Google
              </button>
              <button onClick={() => signIn("github", { callbackUrl: "/auth/oauth-callback" })}
                className="flex items-center justify-center gap-2 border-2 border-green-200 rounded-xl py-3 hover:bg-green-50 hover:border-green-300 transition-all font-medium text-gray-700 text-sm">
                <img src="/github.svg" className="w-5 h-5" alt="GitHub" /> GitHub
              </button>
            </div>

            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-green-200 to-transparent" />
              <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">or</span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-green-200 to-transparent" />
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-5 text-green-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com" required
                  className="w-full pl-12 pr-4 py-3.5 bg-green-50/50 border-2 border-green-200 rounded-xl text-gray-900 placeholder:text-gray-400 text-sm font-medium" />
              </div>

              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-5 text-green-400" />
                <input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password" required
                  className="w-full pl-12 pr-12 py-3.5 bg-green-50/50 border-2 border-green-200 rounded-xl text-gray-900 placeholder:text-gray-400 text-sm font-medium" />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-green-300 text-green-600 focus:ring-green-500" />
                  <span className="text-gray-600 text-xs">Remember me</span>
                </label>
                <Link href="/forgot-password" className="text-green-600 hover:text-green-700 font-medium text-xs">
                  Forgot password?
                </Link>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                  <p className="text-red-700 text-sm font-medium">{error}</p>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="w-full btn-primary py-3.5 text-sm flex items-center justify-center gap-2 disabled:opacity-50">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Signing in...
                  </span>
                ) : (
                  <>Sign in <ArrowRight className="size-4" /></>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-500">
                New to GAIA?{" "}
                <Link href="/signup" className="text-green-600 hover:text-green-700 font-semibold hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-400 flex items-center justify-center gap-1.5">
              <Lock className="size-3" /> Secure login protected by industry-standard encryption
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}