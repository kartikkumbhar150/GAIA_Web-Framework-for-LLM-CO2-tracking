"use client";

import Link from "next/link";
import {
  Leaf, TrendingDown, BarChart3, Zap, Shield, ArrowRight,
  Settings, Globe, Users, Target, Award, Code, Monitor,
  Lightbulb, ChevronRight, CheckCircle2, Sparkles, Cpu,
  Activity, Layers, Clock, GitBranch, Lock, Eye,
  MessageSquare, Download, ExternalLink, Star, HeartHandshake
} from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useState, useEffect, useRef } from "react";

/* ─── Animation Variants ─────────────────────────────────── */

const fadeUp: any = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.25, 0.4, 0.25, 1] } },
};

const fadeRight: any = {
  hidden: { opacity: 0, x: -40 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.7, ease: [0.25, 0.4, 0.25, 1] } },
};

const stagger: any = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
};

const scaleIn: any = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.6, ease: "easeOut" } },
};

/* ─── Animated Counter Hook ──────────────────────────────── */

function useCounter(end: number, duration: number = 2000, start: boolean = true) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime: number;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [end, duration, start]);
  return count;
}

/* ─── Floating Particles ─────────────────────────────────── */

function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full animate-particle"
          style={{
            width: `${8 + i * 4}px`,
            height: `${8 + i * 4}px`,
            background: `rgba(34, 197, 94, ${0.08 + i * 0.02})`,
            left: `${10 + i * 12}%`,
            top: `${15 + (i % 3) * 25}%`,
            animationDelay: `${i * 1.2}s`,
            animationDuration: `${6 + i * 2}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ─── 3D Globe Component ─────────────────────────────────── */

function Globe3D() {
  return (
    <div className="relative w-72 h-72 lg:w-96 lg:h-96 mx-auto">
      {/* Core sphere */}
      <div className="absolute inset-8 rounded-full bg-gradient-to-br from-green-200 via-emerald-300 to-green-400 shadow-2xl animate-spin-slow opacity-90" />
      {/* Grid lines */}
      <div className="absolute inset-6 rounded-full border-2 border-green-300/30 animate-spin-slow" style={{ animationDuration: '25s' }} />
      <div className="absolute inset-10 rounded-full border border-green-200/20 animate-spin-slow" style={{ animationDuration: '35s', animationDirection: 'reverse' }} />
      {/* Glow */}
      <div className="absolute inset-0 rounded-full bg-green-400/10 blur-3xl animate-pulse-glow" />
      {/* Orbiting dots */}
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="absolute inset-0 animate-orbit" style={{
          animationDuration: `${12 + i * 5}s`,
          animationDelay: `${i * 3}s`,
        }}>
          <div className={`w-3 h-3 rounded-full ${i % 2 === 0 ? 'bg-emerald-500' : 'bg-green-400'} shadow-lg`} />
        </div>
      ))}
      {/* Center leaf icon */}
      <div className="absolute inset-0 flex items-center justify-center z-10">
        <div className="p-6 bg-white/90 rounded-3xl shadow-xl backdrop-blur-sm">
          <Leaf className="w-12 h-12 text-green-600" />
        </div>
      </div>
    </div>
  );
}

/* ─── Section Heading Component ──────────────────────────── */

function SectionHeading({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) {
  return (
    <motion.div
      initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }}
      variants={stagger}
      className="text-center max-w-3xl mx-auto mb-16"
    >
      <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-100/80 border border-green-200/50 text-green-800 text-sm font-semibold mb-5 backdrop-blur-sm">
        <Sparkles className="w-3.5 h-3.5" />
        {badge}
      </motion.div>
      <motion.h2 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-5 leading-tight tracking-tight">
        {title}
      </motion.h2>
      <motion.p variants={fadeUp} className="text-lg text-gray-600 leading-relaxed">{subtitle}</motion.p>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN LANDING PAGE
   ═══════════════════════════════════════════════════════════ */

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll();
  const heroOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const features = [
    { icon: Monitor, title: "Real-Time Monitoring", desc: "Track every LLM API call with live CO₂ estimates. See your carbon impact the moment it happens." },
    { icon: Layers, title: "Project-Level Tracking", desc: "Organize prompts by project. Set CO₂ budgets, token limits, and receive alerts before you exceed them." },
    { icon: Code, title: "Python SDK Integration", desc: "Drop-in CodeCarbon and EcoLogits support. Track ML training emissions alongside API inference." },
    { icon: Globe, title: "Regional Carbon Data", desc: "Real-time grid carbon intensity from Electricity Maps. Route workloads to the greenest data centers." },
    { icon: Shield, title: "Privacy-First Design", desc: "We never store your prompts. Only metadata like model, token count, and region are logged." },
    { icon: Award, title: "Sustainability Badges", desc: "Earn green badges for milestones—first 1kg CO₂ saved, 10k optimized tokens, and more." },
  ];

  const howItWorks = [
    { step: "01", title: "Connect Your Stack", desc: "Integrate with OpenAI, Anthropic, Gemini, or your custom ML pipeline using our SDK or browser extension.", icon: GitBranch },
    { step: "02", title: "Track Automatically", desc: "Every API call is intercepted and enriched with CO₂, energy, and water consumption estimates in real time.", icon: Activity },
    { step: "03", title: "Optimize & Reduce", desc: "Get AI-powered recommendations to reduce emissions—model swaps, caching strategies, off-peak scheduling.", icon: TrendingDown },
  ];

  const integrations = [
    { name: "OpenAI", color: "bg-gray-900", letter: "O" },
    { name: "Anthropic", color: "bg-orange-600", letter: "A" },
    { name: "Google Gemini", color: "bg-blue-600", letter: "G" },
    { name: "Meta Llama", color: "bg-blue-800", letter: "M" },
    { name: "Mistral", color: "bg-orange-500", letter: "Mi" },
    { name: "DeepSeek", color: "bg-purple-600", letter: "D" },
    { name: "CodeCarbon", color: "bg-green-700", letter: "CC" },
    { name: "EcoLogits", color: "bg-teal-600", letter: "EL" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-white to-green-50/30 relative overflow-hidden selection:bg-green-200/60">

      {/* ─── Background Decorations ─── */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div className="absolute -top-40 -right-40 w-[700px] h-[700px] blob-green opacity-40" />
        <div className="absolute top-1/3 -left-60 w-[500px] h-[500px] blob-green opacity-25" style={{ animationDelay: '4s' }} />
        <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] blob-green opacity-20" style={{ animationDelay: '8s' }} />
      </div>
      <FloatingParticles />

      {/* ═══ HEADER ═══════════════════════════════════════ */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "glass-strong shadow-lg shadow-green-900/5 py-3"
          : "bg-transparent py-5"
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2.5">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg shadow-green-500/25 glow-green">
              <Leaf className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-extrabold text-gradient tracking-tight">GAIA</span>
          </motion.div>

          <motion.nav initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="hidden lg:flex items-center gap-8">
            {["Features", "How It Works", "Integrations", "Mission"].map((item) => (
              <a key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`}
                className="text-sm font-medium text-gray-600 hover:text-green-700 transition-colors relative group">
                {item}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-green-500 transition-all group-hover:w-full" />
              </a>
            ))}
          </motion.nav>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3">
            <Link href="/login" className="text-sm font-semibold text-gray-700 hover:text-green-700 transition-colors hidden sm:block px-4 py-2">
              Log in
            </Link>
            <Link href="/signup" className="group relative px-6 py-2.5 text-sm font-semibold text-white rounded-full overflow-hidden glow-button">
              <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-600 transition-all group-hover:scale-105" />
              <div className="relative flex items-center gap-2">
                Get Started <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </motion.div>
        </div>
      </header>

      {/* ═══ HERO SECTION ═════════════════════════════════ */}
      <section ref={heroRef} className="relative pt-32 pb-20 lg:pt-44 lg:pb-32 px-6 min-h-screen flex items-center">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center">

            {/* Left Column */}
            <motion.div variants={stagger} initial="hidden" animate="visible" className="space-y-8 relative z-10">
              <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-green-200/50 text-green-800 text-sm font-semibold">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
                </span>
                AI Carbon Intelligence Platform
              </motion.div>

              <motion.h1 variants={fadeUp} className="text-5xl lg:text-7xl font-extrabold text-gray-900 leading-[1.08] tracking-tight">
                Make Your AI{" "}
                <span className="text-gradient-hero">
                  Sustainable.
                </span>
                <br />
                <span className="text-gradient">Measured.</span>{" "}
                <span className="text-gray-700">Optimized.</span>
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg lg:text-xl text-gray-600 leading-relaxed max-w-xl">
                GAIA tracks, analyzes, and reduces the carbon footprint of your AI and ML workloads—from GPT-4 API calls to PyTorch training runs. Real-time monitoring. Project-level budgets. Zero stored prompts.
              </motion.p>

              <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center gap-4 pt-2">
                <Link href="/signup" className="w-full sm:w-auto btn-primary text-lg px-10 py-4 flex justify-center items-center gap-2 glow-button">
                  Start Tracking Free <ArrowRight className="w-5 h-5" />
                </Link>
                <Link href="/dashboard" className="w-full sm:w-auto btn-secondary text-lg px-10 py-4 flex justify-center items-center gap-2">
                  <Eye className="w-5 h-5" /> View Demo
                </Link>
              </motion.div>

              <motion.div variants={fadeUp} className="flex items-center gap-6 pt-2 text-sm text-gray-500">
                <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-500" /> Free forever</span>
                <span className="flex items-center gap-1.5"><Lock className="w-4 h-4 text-green-500" /> Privacy-first</span>
                <span className="flex items-center gap-1.5"><Zap className="w-4 h-4 text-green-500" /> Zero-config setup</span>
              </motion.div>
            </motion.div>

            {/* Right Column — 3D Globe */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotateY: 15 }}
              animate={{ opacity: 1, scale: 1, rotateY: 0 }}
              transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
              className="hidden lg:block"
            >
              <Globe3D />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ STATS COUNTER ════════════════════════════════ */}
      <section className="py-16 border-y border-green-100 bg-white/60 glass">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: 2400000, suffix: "+", label: "Tokens Tracked", format: (n: number) => `${(n / 1000000).toFixed(1)}M` },
              { value: 856, suffix: "kg", label: "CO₂ Saved", format: (n: number) => n.toString() },
              { value: 24, suffix: "+", label: "LLM Models", format: (n: number) => n.toString() },
              { value: 99, suffix: "%", label: "Uptime", format: (n: number) => n.toString() },
            ].map(({ value, suffix, label, format }, i) => (
              <motion.div key={label} variants={fadeUp} className="text-center">
                <div className="text-4xl lg:text-5xl font-extrabold text-gradient counter-value">
                  {format(useCounter(value, 2500))}
                  <span className="text-green-500">{suffix}</span>
                </div>
                <div className="text-sm text-gray-500 mt-2 font-medium">{label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══ WHAT WE DO ═══════════════════════════════════ */}
      <section id="features" className="py-24 lg:py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            badge="What We Do"
            title="Complete Carbon Intelligence for AI Teams"
            subtitle="From inference API calls to full ML training pipelines — GAIA gives you the visibility and tools to build AI responsibly."
          />

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }} variants={stagger}
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={i} variants={fadeUp}
                className="glass-card rounded-2xl p-7 group cursor-default">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-100 to-emerald-50 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300 glow-green">
                  <f.icon className="w-7 h-7 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{f.title}</h3>
                <p className="text-gray-600 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ═════════════════════════════════ */}
      <section id="how-it-works" className="py-24 lg:py-32 px-6 bg-white/50">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            badge="How It Works"
            title="Three Steps to Carbon-Intelligent AI"
            subtitle="Integrate once, monitor forever. No code changes to your prompt logic required."
          />

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-24 left-1/6 right-1/6 h-0.5 bg-gradient-to-r from-green-200 via-green-400 to-green-200 z-0" />

            {howItWorks.map((s, i) => (
              <motion.div key={i} variants={fadeUp} className="relative z-10">
                <div className="glass-card rounded-2xl p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/25 glow-green">
                    <s.icon className="w-8 h-8 text-white" />
                  </div>
                  <div className="text-xs font-bold text-green-600 uppercase tracking-widest mb-3">Step {s.step}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{s.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══ DASHBOARD PREVIEW ════════════════════════════ */}
      <section className="py-24 lg:py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            badge="Live Dashboard"
            title="Everything You Need, At a Glance"
            subtitle="A beautiful, real-time dashboard showing your AI carbon footprint with actionable insights."
          />

          <motion.div
            initial={{ opacity: 0, y: 50, rotateX: 8 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="perspective-1500"
          >
            <div className="glass-card rounded-3xl p-8 lg:p-10 max-w-5xl mx-auto animate-float" style={{ animationDuration: '8s' }}>
              {/* Browser dots */}
              <div className="flex items-center gap-2 mb-6 pb-4 border-b border-green-100">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
                <span className="ml-4 text-xs text-gray-400 font-mono">gaia.dashboard/overview</span>
              </div>

              <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                  { label: "Total Prompts", value: "12,847", change: "+14%", color: "text-blue-600", bg: "bg-blue-50" },
                  { label: "CO₂ Saved", value: "2.4kg", change: "-23%", color: "text-green-600", bg: "bg-green-50" },
                  { label: "Tokens Tracked", value: "4.8M", change: "+31%", color: "text-purple-600", bg: "bg-purple-50" },
                  { label: "Efficiency", value: "94%", change: "+5%", color: "text-emerald-600", bg: "bg-emerald-50" },
                ].map(({ label, value, change, color, bg }) => (
                  <div key={label} className={`${bg} rounded-xl p-4 border border-gray-100`}>
                    <div className={`text-2xl font-bold ${color}`}>{value}</div>
                    <div className="text-xs text-gray-500 mt-1">{label}</div>
                    <div className="text-xs text-green-600 font-semibold mt-2">{change} vs last month</div>
                  </div>
                ))}
              </div>

              {/* Chart placeholder */}
              <div className="bg-green-50/50 rounded-xl p-6 border border-green-100">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold text-gray-900">CO₂ Emissions Trend</span>
                  <span className="text-xs text-gray-400 bg-white px-3 py-1 rounded-full">Last 30 days</span>
                </div>
                <div className="flex items-end gap-1.5 h-32">
                  {[40, 55, 35, 65, 45, 70, 50, 38, 60, 42, 55, 30, 48, 62, 35, 45, 55, 40, 50, 35, 42, 58, 30, 25, 38, 42, 35, 28, 32, 25].map((h, i) => (
                    <motion.div key={i}
                      initial={{ height: 0 }}
                      whileInView={{ height: `${h}%` }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.03, duration: 0.5 }}
                      className="flex-1 bg-gradient-to-t from-green-500 to-green-300 rounded-t-sm min-w-0"
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ WHO WE ARE / MISSION ════════════════════════ */}
      <section id="mission" className="py-24 lg:py-32 px-6 bg-white/50 border-y border-green-100">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
              <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-100/80 border border-green-200/50 text-green-800 text-sm font-semibold mb-5">
                <HeartHandshake className="w-3.5 h-3.5" />
                Our Mission
              </motion.div>
              <motion.h2 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-6 leading-tight">
                Building AI That Respects <span className="text-gradient">Our Planet</span>
              </motion.h2>
              <motion.div variants={fadeUp} className="space-y-5 text-gray-600 leading-relaxed text-lg">
                <p>
                  AI is transforming every industry — but it comes at an environmental cost. A single GPT-4 query consumes enough energy to power a light bulb for several minutes. Training large models can emit as much CO₂ as five cars over their lifetime.
                </p>
                <p>
                  <strong className="text-gray-900">GAIA exists to change that.</strong> We believe that sustainable AI isn&apos;t a tradeoff — it&apos;s a competitive advantage. By making carbon emissions visible, measurable, and actionable, we empower developers and teams to build AI responsibly.
                </p>
                <p>
                  Our platform integrates with every major LLM provider and ML framework, providing real-time carbon tracking at the project level. Set budgets. Get alerts. Optimize. Every fraction of a gram matters.
                </p>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="space-y-5"
            >
              {[
                { icon: Target, title: "Our Goal", desc: "Reduce global AI carbon emissions by making environmental impact a first-class metric in every ML pipeline." },
                { icon: Users, title: "Who We Serve", desc: "AI engineers, ML teams, startups, and enterprises building with LLMs, computer vision, NLP, and generative AI." },
                { icon: Globe, title: "Global Impact", desc: "We source real-time carbon intensity data from electricity grids worldwide, ensuring accuracy across GCP, AWS, and Azure." },
                { icon: Lightbulb, title: "Open & Transparent", desc: "Our emission models are based on peer-reviewed research. We publish our methodology and welcome contributions." },
              ].map(({ icon: Icon, title, desc }, i) => (
                <div key={i} className="glass-card rounded-2xl p-6 flex gap-5 items-start">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-100 to-emerald-50 flex items-center justify-center flex-shrink-0 glow-green">
                    <Icon className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 mb-1">{title}</h4>
                    <p className="text-gray-600 text-sm leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ INTEGRATIONS ═════════════════════════════════ */}
      <section id="integrations" className="py-24 lg:py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            badge="Integrations"
            title="Works With Your Entire AI Stack"
            subtitle="Seamless integration with all major LLM providers, ML frameworks, and carbon tracking libraries."
          />

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="grid grid-cols-2 sm:grid-cols-4 gap-5 max-w-3xl mx-auto">
            {integrations.map(({ name, color, letter }, i) => (
              <motion.div key={i} variants={scaleIn} className="glass-card rounded-2xl p-6 text-center group cursor-default">
                <div className={`w-14 h-14 ${color} rounded-2xl flex items-center justify-center mx-auto mb-4 text-white font-bold text-lg group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
                  {letter}
                </div>
                <div className="text-sm font-semibold text-gray-900">{name}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══ CODE INTEGRATION PREVIEW ════════════════════ */}
      <section className="py-24 lg:py-32 px-6 bg-gray-900 relative overflow-hidden">
        <div className="absolute inset-0 dot-pattern opacity-10" />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 text-sm font-semibold mb-5">
              <Code className="w-3.5 h-3.5" /> Developer-First
            </div>
            <h2 className="text-4xl lg:text-5xl font-extrabold text-white mb-5 leading-tight">
              Integrate in <span className="text-green-400">3 Lines</span> of Code
            </h2>
            <p className="text-lg text-gray-400 leading-relaxed">
              Track your ML training carbon emissions with CodeCarbon, or monitor LLM API calls with EcoLogits. GAIA connects to both.
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="grid lg:grid-cols-2 gap-8 max-w-5xl mx-auto"
          >
            {/* CodeCarbon example */}
            <div className="bg-gray-800/80 backdrop-blur-xl rounded-2xl border border-gray-700/50 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 bg-gray-800 border-b border-gray-700/50">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-3 text-xs text-gray-400 font-mono">train_model.py — CodeCarbon</span>
              </div>
              <pre className="p-5 text-sm font-mono text-gray-300 overflow-x-auto leading-relaxed">
                <code>{`from codecarbon import EmissionsTracker
from gaia_sdk import GaiaReporter

tracker = EmissionsTracker(
    project_name="my-bert-finetune"
)
tracker.start()

# Your training code
model.train(epochs=10)

emissions = tracker.stop()

# Auto-report to GAIA dashboard
GaiaReporter.send(
    project_id="proj_abc123",
    emissions=emissions
)`}</code>
              </pre>
            </div>

            {/* EcoLogits example */}
            <div className="bg-gray-800/80 backdrop-blur-xl rounded-2xl border border-gray-700/50 overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3 bg-gray-800 border-b border-gray-700/50">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-3 text-xs text-gray-400 font-mono">inference.py — EcoLogits</span>
              </div>
              <pre className="p-5 text-sm font-mono text-gray-300 overflow-x-auto leading-relaxed">
                <code>{`from ecologits import EcoLogits
from openai import OpenAI

# One-line activation
EcoLogits.init(providers=["openai"])

client = OpenAI()
response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user",
               "content": "Explain AI sustainability"}]
)

# Access carbon impact
print(response.impacts.energy.value)
print(response.impacts.gwp.value)
# ≈ 0.42 Wh energy, 0.18g CO₂`}</code>
              </pre>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ BROWSER EXTENSION PREVIEW ═══════════════════ */}
      <section className="py-24 lg:py-32 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
              <motion.div variants={fadeUp}>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-100 border border-green-200/50 text-green-800 text-sm font-semibold mb-5">
                  <Monitor className="w-3.5 h-3.5" /> Browser Extension
                </div>
                <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-5 leading-tight">
                  Track CO₂ While You <span className="text-gradient">Chat</span>
                </h2>
                <p className="text-lg text-gray-600 leading-relaxed mb-8">
                  Our Chrome extension automatically detects when you&apos;re using ChatGPT, Gemini, Claude, or Copilot. It counts tokens in real time and logs your carbon footprint to the GAIA dashboard — no setup needed.
                </p>
              </motion.div>
              <motion.div variants={fadeUp} className="space-y-3">
                {["Auto-detects ChatGPT, Gemini, Claude & more", "Real-time token counting as you type", "Floating CO₂ badge on every AI chat", "Syncs with your dashboard projects"].map((t, i) => (
                  <div key={i} className="flex items-center gap-3 text-gray-700">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span className="font-medium">{t}</span>
                  </div>
                ))}
              </motion.div>
            </motion.div>

            {/* Extension Mockup */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="flex justify-center"
            >
              <div className="w-80 glass-card rounded-2xl overflow-hidden animate-float" style={{ animationDuration: '7s' }}>
                <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-5 text-white">
                  <div className="flex items-center gap-2 mb-3">
                    <Leaf className="w-6 h-6" />
                    <span className="text-lg font-bold">GAIA Tracker</span>
                  </div>
                  <div className="text-green-100 text-xs">Chrome Extension v2.0</div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-green-50 rounded-xl p-3 text-center border border-green-100">
                      <div className="text-2xl font-bold text-green-700">0.42g</div>
                      <div className="text-xs text-gray-500 mt-1">CO₂ this session</div>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
                      <div className="text-2xl font-bold text-blue-700">2,847</div>
                      <div className="text-xs text-gray-500 mt-1">Tokens used</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 font-medium">ChatGPT (GPT-4o)</span>
                      <span className="text-green-600 font-bold">65%</span>
                    </div>
                    <div className="w-full h-2 bg-green-100 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full" style={{ width: '65%' }} />
                    </div>
                  </div>
                  <div className="text-center pt-2">
                    <span className="text-xs text-gray-400">Session: 14 min · 8 prompts</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ CARBON OFFSET SECTION ═══════════════════════ */}
      <section className="py-24 lg:py-32 px-6 bg-gradient-to-br from-green-50 to-emerald-50/30 border-y border-green-100">
        <div className="max-w-7xl mx-auto">
          <SectionHeading
            badge="Carbon Offsets"
            title="Go Beyond Tracking — Offset Your Impact"
            subtitle="See real-world equivalents of your AI emissions and discover carbon offset opportunities."
          />

          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}
            className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { value: "12.4km", label: "Car Travel Equivalent", sub: "Based on your total CO₂ emissions", icon: "🚗" },
              { value: "3 trees", label: "Trees Needed to Offset", sub: "Annual sequestration equivalent", icon: "🌳" },
              { value: "847 min", label: "Light Bulb Hours", sub: "100W bulb energy equivalent", icon: "💡" },
            ].map(({ value, label, sub, icon }, i) => (
              <motion.div key={i} variants={scaleIn} className="glass-card rounded-2xl p-8 text-center">
                <div className="text-4xl mb-4">{icon}</div>
                <div className="text-3xl font-extrabold text-gradient mb-2">{value}</div>
                <div className="text-sm font-bold text-gray-900 mb-1">{label}</div>
                <div className="text-xs text-gray-500">{sub}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══ CTA SECTION ═════════════════════════════════ */}
      <section className="py-24 lg:py-32 relative overflow-hidden bg-gradient-to-br from-gray-900 via-gray-900 to-green-900/30">
        <div className="absolute inset-0 dot-pattern opacity-5" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-green-500/10 rounded-full blur-[120px]" />

        <div className="max-w-4xl mx-auto px-6 relative z-10 text-center">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/20 border border-green-500/30 text-green-400 text-sm font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Join the Movement
            </motion.div>
            <motion.h2 variants={fadeUp} className="text-4xl lg:text-6xl font-extrabold text-white mb-6 leading-tight">
              Ready to Build<br /><span className="text-green-400">Sustainable AI?</span>
            </motion.h2>
            <motion.p variants={fadeUp} className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto">
              Join thousands of developers tracking and reducing their AI carbon footprint. Free forever. No credit card required.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/signup"
                className="group inline-flex items-center gap-2 px-10 py-4 bg-green-500 text-white rounded-full font-semibold text-lg hover:bg-green-400 glow-green-lg transition-all hover:-translate-y-1">
                Start Tracking Now <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link href="/dashboard"
                className="inline-flex items-center gap-2 px-10 py-4 bg-white/10 text-white rounded-full font-semibold text-lg hover:bg-white/20 border border-white/20 transition-all">
                View Live Demo
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══ FOOTER ══════════════════════════════════════ */}
      <footer className="bg-gray-950 pt-16 pb-8 border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-green-600 rounded-lg">
                  <Leaf className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">GAIA</span>
              </div>
              <p className="text-sm text-gray-500 leading-relaxed">
                Making AI sustainable, one prompt at a time. Track, analyze, and reduce your carbon footprint.
              </p>
            </div>

            {[
              { title: "Product", links: ["Dashboard", "Projects", "Extensions", "API Docs"] },
              { title: "Integrations", links: ["OpenAI", "Anthropic", "CodeCarbon", "EcoLogits"] },
              { title: "Company", links: ["About", "Blog", "Careers", "Contact"] },
            ].map(({ title, links }) => (
              <div key={title}>
                <h4 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">{title}</h4>
                <ul className="space-y-2.5">
                  {links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-sm text-gray-500 hover:text-green-400 transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between text-sm text-gray-600">
            <p>© {new Date().getFullYear()} GAIA Carbon Intelligence. Building sustainable AI ecosystems.</p>
            <div className="flex items-center gap-6 mt-4 md:mt-0">
              <a href="#" className="hover:text-green-400 transition-colors">Privacy</a>
              <a href="#" className="hover:text-green-400 transition-colors">Terms</a>
              <a href="#" className="hover:text-green-400 transition-colors">Status</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
