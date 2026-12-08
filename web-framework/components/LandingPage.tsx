import Link from "next/link";
import {
  Leaf, BarChart3, Activity, Globe, CheckCircle2, Download, PlayCircle,
} from "lucide-react";

const NAV = [
  { label: "Platform", href: "#platform" },
  { label: "Integrations", href: "#integrations" },
  { label: "Extension", href: "#extension" },
  { label: "Docs", href: "/docs" },
];

const FOOTER_LINKS = [
  { title: "Product", links: [{ l: "Platform", h: "#platform" }, { l: "Integrations", h: "#integrations" }, { l: "Extension", h: "#extension" }, { l: "Dashboard", h: "/dashboard" }] },
  { title: "Resources", links: [{ l: "Documentation", h: "/docs" }, { l: "API Reference", h: "/docs" }] },
  { title: "Company", links: [{ l: "Contact", h: "/contact" }] },
];

const CALLS = [
  { initial: "O", name: "OpenAI GPT-4", region: "us-east-1", co2: "0.42 g CO₂", tokens: "842 tokens" },
  { initial: "A", name: "Claude 3.5 Sonnet", region: "eu-west-3", co2: "0.18 g CO₂", tokens: "1,024 tokens" },
];

const BARS = [40, 55, 35, 65, 45, 70, 50, 38, 60, 80, 55, 45, 60, 90, 75, 55, 40, 70, 85, 60];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-green-100 selection:text-green-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-green-700" />
            <span className="text-lg font-semibold tracking-tight">GAIA</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Main">
            {NAV.map(({ label, href }) =>
              href.startsWith("#") ? (
                <a key={label} href={href} className="text-sm text-slate-600 hover:text-slate-900">
                  {label}
                </a>
              ) : (
                <Link key={label} href={href} className="text-sm text-slate-600 hover:text-slate-900">
                  {label}
                </Link>
              )
            )}
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:block text-sm text-slate-600 hover:text-slate-900 px-3 py-2">
              Log in
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium text-white bg-slate-900 hover:bg-slate-700 rounded-md px-4 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              Get started free
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="px-6 pt-20 lg:pt-28 pb-16">
          <div className="max-w-6xl mx-auto">
            <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.1]">
              Carbon tracking for LLM applications and ML pipelines
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-slate-600 leading-relaxed">
              Measure the emissions of every model call and training run, see where they come from, and
              cut them without changing how you build.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-md bg-slate-900 hover:bg-slate-700 text-white font-medium px-6 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                Start tracking free
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-900 font-medium px-6 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <PlayCircle className="w-4 h-4" /> View demo
              </Link>
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
              <CheckCircle2 className="w-4 h-4 text-slate-400" /> No credit card required
            </p>

            {/* Dashboard preview */}
            <div className="mt-16 rounded-lg border border-slate-200 overflow-hidden bg-white">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
                <span className="text-sm font-medium text-slate-700">Dashboard</span>
                <span className="text-xs text-slate-500">Sample data</span>
              </div>
              <div className="grid md:grid-cols-[200px_1fr]">
                <div className="hidden md:block border-r border-slate-200 p-4">
                  <ul className="space-y-1 text-sm">
                    <li className="flex items-center gap-2 px-3 py-2 rounded-md bg-slate-100 font-medium text-slate-900">
                      <BarChart3 className="w-4 h-4" /> Overview
                    </li>
                    <li className="flex items-center gap-2 px-3 py-2 text-slate-500">
                      <Activity className="w-4 h-4" /> Live usage
                    </li>
                    <li className="flex items-center gap-2 px-3 py-2 text-slate-500">
                      <Globe className="w-4 h-4" /> Regions
                    </li>
                  </ul>
                </div>
                <div className="p-6 space-y-6">
                  <dl className="grid sm:grid-cols-3 gap-4">
                    {[
                      { t: "Total CO₂ saved", v: "1,248 kg", n: "14% more than last week" },
                      { t: "Active projects", v: "24", n: "3 near limit" },
                      { t: "Average efficiency", v: "92%", n: "Optimal range" },
                    ].map(({ t, v, n }) => (
                      <div key={t} className="rounded-md border border-slate-200 p-4">
                        <dt className="text-sm text-slate-500">{t}</dt>
                        <dd className="mt-1 text-2xl font-semibold">{v}</dd>
                        <p className="mt-1 text-xs text-slate-500">{n}</p>
                      </div>
                    ))}
                  </dl>
                  <div className="rounded-md border border-slate-200 p-4">
                    <div className="flex items-end gap-1.5 h-40" aria-hidden="true">
                      {BARS.map((h, i) => (
                        <div key={i} className="flex-1 bg-green-600 rounded-sm" style={{ height: `${h}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compatibility */}
        <section className="px-6 py-10 border-y border-slate-200 bg-slate-50">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center gap-4 md:gap-10">
            <p className="text-sm text-slate-500 shrink-0">Works with</p>
            <ul className="flex flex-wrap gap-x-8 gap-y-2 text-slate-700 font-medium">
              {["OpenAI", "Anthropic", "Gemini", "CodeCarbon", "EcoLogits"].map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Platform */}
        <section id="platform" className="scroll-mt-16 px-6 py-24">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div>
              <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
                See the carbon cost of each request
              </h2>
              <p className="mt-5 text-lg text-slate-600 leading-relaxed">
                GAIA intercepts your LLM API calls and estimates emissions from the model, the prompt
                length, and the data center region. No digging through logs.
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  "Support for OpenAI, Anthropic, and Gemini",
                  "Real-time token and energy estimation",
                  "Grid carbon intensity by region",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-slate-700">
                    <CheckCircle2 className="w-5 h-5 mt-0.5 text-green-700 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-slate-200 divide-y divide-slate-200">
              {CALLS.map(({ initial, name, region, co2, tokens }) => (
                <div key={name} className="flex items-center justify-between gap-4 p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-slate-100 text-slate-700 font-semibold flex items-center justify-center">
                      {initial}
                    </div>
                    <div>
                      <div className="font-medium">{name}</div>
                      <div className="text-xs text-slate-500">{region}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-green-700">{co2}</div>
                    <div className="text-xs text-slate-500">{tokens}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Integrations */}
        <section id="integrations" className="scroll-mt-16 px-6 py-24 border-t border-slate-200 bg-slate-50">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="order-2 lg:order-1 rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-800 text-xs text-slate-400 font-mono">train.py</div>
              <pre className="p-5 text-sm font-mono text-slate-200 leading-relaxed overflow-x-auto">
                <code>{`from codecarbon import EmissionsTracker
from gaia_sdk import GaiaReporter

tracker = EmissionsTracker(
    project_name="my-bert-finetune"
)
tracker.start()

# Train your model
model.train(epochs=10)
emissions = tracker.stop()

# Auto-sync to dashboard
GaiaReporter.send(emissions)`}</code>
              </pre>
            </div>

            <div className="order-1 lg:order-2">
              <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
                Works with your existing ML stack
              </h2>
              <p className="mt-5 text-lg text-slate-600 leading-relaxed">
                Whether you&apos;re fine-tuning an LLM with PyTorch or running API inference, GAIA connects
                through Python SDKs like CodeCarbon and EcoLogits.
              </p>
              <Link
                href="/docs"
                className="mt-6 inline-block font-medium text-slate-900 underline underline-offset-4 decoration-slate-300 hover:decoration-slate-900"
              >
                Read the integration guide
              </Link>
            </div>
          </div>
        </section>

        {/* Extension */}
        <section id="extension" className="scroll-mt-16 px-6 py-24">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight leading-tight">
                Track emissions in your browser
              </h2>
              <p className="mt-5 text-lg text-slate-600 leading-relaxed max-w-xl">
                Using ChatGPT, Gemini, or Claude? Install the Chrome extension to track your footprint
                across web-based AI tools without writing code.
              </p>
            </div>
            <div className="lg:justify-self-end">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-md border border-slate-300 hover:bg-slate-50 text-slate-900 font-medium px-6 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <Download className="w-4 h-4" /> Add to Chrome, it&apos;s free
              </button>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-6 pb-24">
          <div className="max-w-6xl mx-auto rounded-lg bg-slate-900 px-8 py-14 lg:px-14 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl font-semibold tracking-tight text-white leading-tight">
                Start measuring your AI&apos;s footprint
              </h2>
              <p className="mt-3 text-slate-300">Set up in minutes. Free for individuals.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-md bg-white hover:bg-slate-200 text-slate-900 font-medium px-6 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                Get started free
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center justify-center rounded-md border border-slate-600 hover:bg-slate-800 text-white font-medium px-6 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                Contact us
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-6 pt-14 pb-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <Leaf className="w-5 h-5 text-green-700" />
                <span className="text-lg font-semibold tracking-tight">GAIA</span>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed max-w-sm">
                Track, analyze, and reduce the carbon footprint of your LLM applications.
              </p>
            </div>

            {FOOTER_LINKS.map(({ title, links }) => (
              <div key={title}>
                <h3 className="text-sm font-semibold mb-4">{title}</h3>
                <ul className="space-y-3 text-sm">
                  {links.map(({ l, h }) => (
                    <li key={l}>
                      {h.startsWith("#") ? (
                        <a href={h} className="text-slate-500 hover:text-slate-900">{l}</a>
                      ) : (
                        <Link href={h} className="text-slate-500 hover:text-slate-900">{l}</Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-6 text-sm text-slate-500">
            <p>© {new Date().getFullYear()} GAIA. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}