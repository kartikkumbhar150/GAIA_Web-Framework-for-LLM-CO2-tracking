"use client";

import Link from "next/link";
import {
  Leaf, TrendingDown, BarChart3, Zap, Shield, ArrowRight,
  Settings, Globe, Users, Target, Award, Code, Monitor,
  Lightbulb, ChevronRight, CheckCircle2, Sparkles, Cpu,
  Activity, Layers, Clock, GitBranch, Lock, Eye,
  MessageSquare, Download, ExternalLink, Star, HeartHandshake,
  BarChart, PlayCircle
} from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useState, useEffect, useRef } from "react";

/* ─── Animation Variants ─────────────────────────────────── */
const fadeUp: any = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const fadeRight: any = {
  hidden: { opacity: 0, x: -30 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const fadeLeft: any = {
  hidden: { opacity: 0, x: 30 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

const stagger: any = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

export function LandingPage() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-green-100 selection:text-green-900">
      {/* ═══ HEADER ═══════════════════════════════════════ */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-white/90 backdrop-blur-md border-b border-slate-200 py-4 shadow-sm" : "bg-transparent py-6"
      }`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="p-1.5 bg-slate-900 rounded-lg">
              <Leaf className="w-5 h-5 text-green-400" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">GAIA</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-8">
            {["Platform", "Solutions", "Customers", "Docs", "Pricing"].map((item) => (
              <a key={item} href={`#${item.toLowerCase()}`}
                className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
                {item}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-semibold text-slate-600 hover:text-slate-900 hidden sm:block">
              Log in
            </Link>
            <Link href="/signup" className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors">
              Get Started Free
            </Link>
          </div>
        </div>
      </header>

      {/* ═══ HERO SECTION ═════════════════════════════════ */}
      <section className="relative pt-32 lg:pt-48 pb-20 px-6 overflow-hidden">
        {/* Subtle background blob */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[400px] bg-green-50/50 rounded-full blur-[100px] -z-10" />
        
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-4xl mx-auto space-y-8">
            <motion.h1 variants={fadeUp} className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
              Carbon Intelligence for the <span className="text-green-600">AI Era.</span>
            </motion.h1>
            
            <motion.p variants={fadeUp} className="text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Track, analyze, and optimize the environmental impact of your LLM applications and ML pipelines in real time. Build sustainably without slowing down.
            </motion.p>
            
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/signup" className="w-full sm:w-auto px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold text-lg transition-colors shadow-lg shadow-slate-900/20">
                Start Tracking Free
              </Link>
              <Link href="/dashboard" className="w-full sm:w-auto px-8 py-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-900 rounded-xl font-semibold text-lg transition-colors flex items-center justify-center gap-2">
                <PlayCircle className="w-5 h-5" /> View Interactive Demo
              </Link>
            </motion.div>
            <motion.div variants={fadeUp} className="text-sm text-slate-500 pt-2 flex items-center justify-center gap-4">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-slate-400" /> No credit card required</span>
            </motion.div>
          </motion.div>

          {/* DASHBOARD PREVIEW IMAGE/MOCKUP */}
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
            className="mt-20 relative max-w-6xl mx-auto"
          >
            <div className="rounded-2xl border border-slate-200/60 bg-white shadow-2xl overflow-hidden text-left">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50">
                <div className="w-3 h-3 rounded-full bg-slate-200" />
                <div className="w-3 h-3 rounded-full bg-slate-200" />
                <div className="w-3 h-3 rounded-full bg-slate-200" />
              </div>
              <div className="p-8 bg-white grid grid-cols-1 md:grid-cols-4 gap-6">
                 {/* Mockup Dashboard Content */}
                 <div className="hidden md:block col-span-1 border-r border-slate-100 pr-6 space-y-6">
                    <div>
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Metrics</div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-900 bg-slate-100 px-3 py-2 rounded-md"><BarChart3 className="w-4 h-4" /> Overview</div>
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 px-3 py-2"><Activity className="w-4 h-4" /> Live Usage</div>
                        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 px-3 py-2"><Globe className="w-4 h-4" /> Regions</div>
                      </div>
                    </div>
                 </div>
                 <div className="col-span-1 md:col-span-3 space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                       <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                          <div className="text-sm text-slate-500 mb-1">Total CO₂ Saved</div>
                          <div className="text-3xl font-bold text-slate-900">1,248 kg</div>
                          <div className="text-xs text-green-600 font-medium mt-2">↑ 14% vs last week</div>
                       </div>
                       <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                          <div className="text-sm text-slate-500 mb-1">Active Projects</div>
                          <div className="text-3xl font-bold text-slate-900">24</div>
                          <div className="text-xs text-slate-500 font-medium mt-2">3 near limit</div>
                       </div>
                       <div className="bg-slate-50 rounded-xl p-5 border border-slate-100">
                          <div className="text-sm text-slate-500 mb-1">Avg. Efficiency</div>
                          <div className="text-3xl font-bold text-slate-900">92%</div>
                          <div className="text-xs text-green-600 font-medium mt-2">Optimal range</div>
                       </div>
                    </div>
                    {/* Fake Chart */}
                    <div className="bg-slate-50 rounded-xl p-6 border border-slate-100 h-64 flex flex-col justify-end">
                       <div className="flex items-end gap-2 w-full h-48">
                         {[40, 55, 35, 65, 45, 70, 50, 38, 60, 80, 55, 45, 60, 90, 75, 55, 40, 70, 85, 60].map((h, i) => (
                           <div key={i} className="flex-1 bg-green-500/80 hover:bg-green-500 rounded-t-sm transition-all" style={{ height: `${h}%` }} />
                         ))}
                       </div>
                    </div>
                 </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ TRUSTED BY LOGOS ═════════════════════════════ */}
      <section className="py-10 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-8">Trusted by innovative AI teams worldwide</p>
          <div className="flex flex-wrap justify-center items-center gap-12 lg:gap-24 opacity-60 grayscale">
            <span className="text-xl font-bold font-serif tracking-tight text-slate-800">Acme Corp</span>
            <span className="text-xl font-bold tracking-tighter text-slate-800">GLOBAL</span>
            <span className="text-xl font-extrabold italic text-slate-800">TechFlow</span>
            <span className="text-xl font-medium tracking-widest text-slate-800">NEXUS</span>
            <span className="text-xl font-semibold text-slate-800">Stark AI</span>
          </div>
        </div>
      </section>

      {/* ═══ ALTERNATING FEATURE 1 ════════════════════════ */}
      <section className="py-24 lg:py-32 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeRight} className="space-y-6">
              <div className="inline-flex items-center gap-2 text-green-600 font-semibold text-sm uppercase tracking-wider">
                <Monitor className="w-4 h-4" /> Live Tracking
              </div>
              <h2 className="text-4xl lg:text-5xl font-extrabold text-slate-900 leading-tight">
                See your carbon impact as it happens.
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                GAIA intercepts your LLM API calls and calculates real-time emissions based on the model, prompt length, and data center region. Get instant visibility without digging through logs.
              </p>
              <ul className="space-y-4 pt-4">
                {["Support for OpenAI, Anthropic, Gemini", "Real-time token and energy estimation", "Grid carbon intensity integration"].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span className="font-medium">{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
            
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeLeft} className="relative">
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-8 shadow-xl">
                 <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center text-white font-bold">O</div>
                         <div>
                           <div className="font-semibold text-slate-900">OpenAI GPT-4</div>
                           <div className="text-xs text-slate-500">us-east-1</div>
                         </div>
                       </div>
                       <div className="text-right">
                         <div className="font-bold text-green-600">0.42g CO₂</div>
                         <div className="text-xs text-slate-500">842 tokens</div>
                       </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border border-slate-100">
                       <div className="flex items-center gap-3">
                         <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center text-white font-bold">A</div>
                         <div>
                           <div className="font-semibold text-slate-900">Claude 3.5 Sonnet</div>
                           <div className="text-xs text-slate-500">eu-west-3</div>
                         </div>
                       </div>
                       <div className="text-right">
                         <div className="font-bold text-green-600">0.18g CO₂</div>
                         <div className="text-xs text-slate-500">1,024 tokens</div>
                       </div>
                    </div>
                 </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ ALTERNATING FEATURE 2 ════════════════════════ */}
      <section className="py-24 lg:py-32 px-6 bg-slate-50 border-y border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Visual on Left this time */}
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeRight} className="order-2 lg:order-1 relative">
              <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-2xl overflow-hidden text-left">
                 <div className="flex items-center gap-2 mb-6">
                    <div className="w-3 h-3 rounded-full bg-red-500/80" />
                    <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <div className="w-3 h-3 rounded-full bg-green-500/80" />
                    <span className="ml-2 text-xs text-slate-400 font-mono">train.py</span>
                 </div>
                 <pre className="text-sm font-mono text-slate-300 leading-relaxed overflow-x-auto">
<code><span className="text-purple-400">from</span> codecarbon <span className="text-purple-400">import</span> EmissionsTracker
<span className="text-purple-400">from</span> gaia_sdk <span className="text-purple-400">import</span> GaiaReporter

tracker = EmissionsTracker(
    project_name=<span className="text-green-400">"my-bert-finetune"</span>
)
tracker.start()

<span className="text-slate-500"># Train your model</span>
model.train(epochs=10)
emissions = tracker.stop()

<span className="text-slate-500"># Auto-sync to dashboard</span>
GaiaReporter.send(emissions)</code>
                 </pre>
              </div>
            </motion.div>

            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeLeft} className="order-1 lg:order-2 space-y-6">
              <div className="inline-flex items-center gap-2 text-blue-600 font-semibold text-sm uppercase tracking-wider">
                <Code className="w-4 h-4" /> Drop-in Integration
              </div>
              <h2 className="text-4xl lg:text-5xl font-extrabold text-slate-900 leading-tight">
                Works with your existing ML stack.
              </h2>
              <p className="text-lg text-slate-600 leading-relaxed">
                Whether you&apos;re finetuning a massive LLM using PyTorch or running simple API inference, GAIA connects seamlessly via Python SDKs like CodeCarbon and EcoLogits.
              </p>
              <div className="pt-4">
                 <Link href="/docs" className="inline-flex items-center gap-2 text-slate-900 font-semibold hover:text-blue-600 transition-colors">
                    Read the integration guide <ArrowRight className="w-4 h-4" />
                 </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ BROWSER EXTENSION ═══════════════════════════ */}
      <section className="py-24 lg:py-32 px-6">
        <div className="max-w-7xl mx-auto text-center max-w-4xl">
           <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={fadeUp} className="space-y-6">
              <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-xl">
                 <Monitor className="w-8 h-8 text-green-400" />
              </div>
              <h2 className="text-4xl lg:text-5xl font-extrabold text-slate-900 leading-tight">
                 Track emissions directly in your browser.
              </h2>
              <p className="text-xl text-slate-600 leading-relaxed">
                 Using ChatGPT, Gemini, or Claude? Install our Chrome Extension to automatically track your carbon footprint across web-based AI interfaces without writing a single line of code.
              </p>
              <div className="pt-8">
                 <button className="px-8 py-4 bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl font-semibold text-lg transition-colors inline-flex items-center gap-3">
                   <Download className="w-5 h-5" /> Add to Chrome — It&apos;s Free
                 </button>
              </div>
           </motion.div>
        </div>
      </section>

      {/* ═══ CTA SECTION ═════════════════════════════════ */}
      <section className="py-24 lg:py-32 px-6 bg-slate-900 relative overflow-hidden">
        {/* Decorative background for CTA */}
        <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/3 w-[800px] h-[800px] bg-green-500/20 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} className="space-y-8">
            <motion.h2 variants={fadeUp} className="text-4xl lg:text-5xl font-extrabold text-white leading-tight">
              Ready to make your AI <br/> sustainable?
            </motion.h2>
            <motion.p variants={fadeUp} className="text-xl text-slate-400 max-w-2xl mx-auto">
              Join thousands of engineering teams building a greener future. Set up in minutes. Free forever for individuals.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/signup" className="px-8 py-4 bg-green-500 hover:bg-green-400 text-slate-900 rounded-xl font-bold text-lg transition-colors">
                Get Started for Free
              </Link>
              <Link href="/contact" className="px-8 py-4 bg-transparent border border-slate-700 hover:bg-slate-800 text-white rounded-xl font-semibold text-lg transition-colors">
                Talk to Sales
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ═══ FOOTER ══════════════════════════════════════ */}
      <footer className="bg-white pt-20 pb-10 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-16">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-6">
                <div className="p-1.5 bg-slate-900 rounded-lg">
                  <Leaf className="w-5 h-5 text-green-400" />
                </div>
                <span className="text-xl font-bold text-slate-900 tracking-tight">GAIA</span>
              </div>
              <p className="text-slate-500 leading-relaxed max-w-sm">
                Product intelligence for the sustainable AI era. Track, analyze, and offset your LLM carbon footprint.
              </p>
            </div>

            {[
              { title: "Product", links: ["Analytics", "Dashboards", "Integrations", "Pricing"] },
              { title: "Resources", links: ["Documentation", "API Reference", "Blog", "Community"] },
              { title: "Company", links: ["About Us", "Careers", "Legal", "Contact"] },
            ].map(({ title, links }) => (
              <div key={title}>
                <h4 className="font-bold text-slate-900 mb-4">{title}</h4>
                <ul className="space-y-3">
                  {links.map((link) => (
                    <li key={link}>
                      <a href="#" className="text-slate-500 hover:text-slate-900 transition-colors">{link}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-8 flex flex-col md:flex-row items-center justify-between text-sm text-slate-500">
            <p>© {new Date().getFullYear()} GAIA. All rights reserved.</p>
            <div className="flex items-center gap-6 mt-4 md:mt-0">
              <a href="#" className="hover:text-slate-900 transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-slate-900 transition-colors">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
