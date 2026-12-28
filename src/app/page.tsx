import type { Metadata } from "next";
import Link from "next/link";
// Prices come from one place, so the front page can never advertise a number
// the payment server will refuse to charge.
import { PLANS } from "@/lib/plans";
import { BUSINESS, POLICY_LINKS } from "@/lib/business";
import {
  Shield,
  Zap,
  Cpu,
  BarChart3,
  Smartphone,
  Truck,
  Factory,
  Upload,
  Cog,
  Wifi,
  AlertTriangle,
  CheckCircle,
  Check,
  X,
  ArrowRight,
  Lock,
  Globe,
  Award,
  Mail,
  Phone,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Loomvex — live production, defect % and revenue for your mill",
  description:
    "Loomvex turns the shift register your supervisor already fills into a live dashboard, WhatsApp reports and defect alerts. Built in Bhilwara by Himanshu Khudriya, for mills of twenty-five looms upward.",
};

const PORTFOLIO = "https://jskdatascienceservices-create.github.io/portfolio-website/";

/** Saying this plainly is the point. Every vendor in this market promises
 *  everything, and a mill owner has heard it before. */
const DOES_NOT = [
  "It is not an ERP. It will not do your accounts, payroll or GST returns",
  "It does not connect to your looms. A person enters the shift, or you upload a CSV",
  "It does not replace your supervisor's judgement — it shows them the numbers sooner",
  "It cannot fix data nobody enters. If the register is not filled, there is nothing to show",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#0F1624]">
      {/* ANNOUNCEMENT BAR */}
      <div className="bg-gradient-to-r from-[#0F1624] to-[#1a2332] px-4 py-2 text-center text-xs text-white/90">
        <span className="font-semibold">New: WhatsApp shift reports in every plan</span>{" "}
        <span className="mx-3">|</span>{" "}
        <span>Razorpay Secure Payments Live</span>{" "}
        <span className="mx-3">|</span>{" "}
        <span className="font-semibold">Two plans — ₹2,999 and ₹7,999 a month</span>
      </div>

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-lg">L</div>
            <span className="text-[#0F1624] font-bold text-xl tracking-tight">Loomvex</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#about" className="text-slate-600 hover:text-[#0F1624] transition-colors">Who builds this</a>
            <a href="#features" className="text-slate-600 hover:text-[#0F1624] transition-colors">Features</a>
            <a href="#pricing" className="text-slate-600 hover:text-[#0F1624] transition-colors">Pricing</a>
            <a href="#security" className="text-slate-600 hover:text-[#0F1624] transition-colors">Security</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold text-slate-600 hover:text-[#0F1624] transition-colors">Log in</Link>
            <Link href="/signup" className="px-5 py-2.5 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl hover:from-[#D4720A] hover:to-[#C06008] transition-all">Get started</Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0F1624] via-[#1a2332] to-[#0F1624] px-4 sm:px-8 pt-20 pb-28">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.4%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')]" />
        </div>
        <div className="relative max-w-7xl mx-auto">
          {/* min-w-0 on both columns is load-bearing. A grid column sizes to its
              widest item's min-content width, so without it the preview card
              below stretched the column to 469px on a 390px phone and the
              section's overflow-hidden sliced the headline in half. */}
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left min-w-0">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500/20 text-[#E8820C] rounded-full text-xs font-semibold mb-6 border border-orange-500/30">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8820C] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#E8820C]"></span>
                </span>
                Now with one-tap WhatsApp shift reports
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight mb-6">
                Data Science for the
                <br />
                <span className="bg-gradient-to-r from-[#E8820C] via-[#FBBF24] to-[#E8820C] bg-clip-text text-transparent">
                  Factory Floor.
                </span>
              </h1>
              <p className="text-white/70 text-lg sm:text-xl max-w-xl lg:max-w-2xl mb-8 leading-relaxed">
                Live production, defect %, inventory &amp; revenue from the same sheet your supervisor already fills.
                <br />Built for textile &amp; manufacturing SMEs in Bhilwara, Surat, Ichalkaranji &amp; beyond.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link href="/signup" className="group px-8 py-4 bg-white text-[#0F1624] rounded-xl text-base font-semibold shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2">
                  Create your account
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a href="#about" className="px-8 py-4 border-2 border-white/30 text-white rounded-xl text-base font-semibold hover:bg-white/10 hover:border-white/50 transition-all flex items-center justify-center gap-2">
                  Who builds this
                  <span className="w-5 h-5">→</span>
                </a>
              </div>
              <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-white/60">
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>Pay by the month, no lock-in</span></div>
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>No auto-charge — you renew when you choose</span></div>
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>Your data stays yours</span></div>
              </div>
            </div>
            <div className="relative min-w-0">
              <div className="relative bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-2 shadow-2xl">
                <div className="bg-[#0F1624] rounded-xl border border-slate-700 overflow-hidden">
                  <div className="p-4 border-b border-slate-700 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2"><div className="w-8 h-8 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-lg flex items-center justify-center text-white font-extrabold text-sm">L</div><span className="font-semibold text-white">Loomvex Live</span></div>
                    <div className="flex items-center gap-2 text-xs text-white/50"><span className="flex items-center gap-1 text-green-400"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>LIVE</span><span>Updated 2 min ago</span></div>
                  </div>
                  <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Production", value: "12,847 m", trend: "+12%", trendColor: "text-green-400" },
                      { label: "Defect Rate", value: "1.23%", trend: "-0.3%", trendColor: "text-green-400" },
                      { label: "Revenue", value: "₹19.27L", trend: "+8%", trendColor: "text-green-400" },
                      { label: "Efficiency", value: "94.2%", trend: "+2.1%", trendColor: "text-green-400" },
                    ].map((k, i) => (
                      <div key={i} className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                        <p className="text-xs text-white/50 uppercase tracking-wider">{k.label}</p>
                        <p className="text-2xl font-bold text-white mt-1">{k.value}</p>
                        <p className={`text-xs font-medium mt-1 ${k.trendColor}`}>{k.trend} vs yesterday</p>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 border-t border-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3"><h3 className="font-semibold text-white">Loom × Shift Performance</h3><span className="text-xs text-white/50">Last 24 hours</span></div>
                    <div className="overflow-x-auto">
                      {/* A floor width keeps the columns legible and lets the
                          wrapper scroll, rather than squashing "L-01" onto two lines. */}
                      <table className="w-full min-w-[34rem] text-sm">
                        <thead><tr className="text-left text-xs text-white/40 border-b border-slate-700"><th className="py-2 px-3 whitespace-nowrap">Loom</th><th className="py-2 px-3">Shift</th><th className="py-2 px-3">Target</th><th className="py-2 px-3">Actual</th><th className="py-2 px-3 whitespace-nowrap">Defect %</th><th className="py-2 px-3">Status</th></tr></thead>
                        <tbody>
                          {[
                            { loom: "L-01", shift: "Morning", target: 500, actual: 523, defect: 0.8, status: "optimal" },
                            { loom: "L-02", shift: "Morning", target: 500, actual: 487, defect: 1.2, status: "watch" },
                            { loom: "L-03", shift: "Morning", target: 500, actual: 512, defect: 0.5, status: "optimal" },
                            { loom: "L-01", shift: "Afternoon", target: 500, actual: 498, defect: 1.8, status: "watch" },
                            { loom: "L-02", shift: "Afternoon", target: 500, actual: 465, defect: 3.2, status: "alert" },
                            { loom: "L-03", shift: "Afternoon", target: 500, actual: 501, defect: 0.9, status: "optimal" },
                          ].map((row, i) => (
                            <tr key={i} className="border-b border-slate-800/50">
                              <td className="py-2 px-3 font-mono text-white whitespace-nowrap">{row.loom}</td>
                              <td className="py-2 px-3 text-white/70 capitalize">{row.shift}</td>
                              <td className="py-2 px-3 text-white/60">{row.target}</td>
                              <td className="py-2 px-3 font-medium text-white">{row.actual}</td>
                              <td className="py-2 px-3">{row.defect}%</td>
                              <td className="py-2 px-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${row.status === "optimal" ? "bg-green-500/20 text-green-400" : row.status === "watch" ? "bg-amber-500/20 text-amber-400" : "bg-red-500/20 text-red-400"}`}>{row.status === "optimal" ? "Optimal" : row.status === "watch" ? "Watch" : "Alert"}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT THE PRODUCT DOES.
          This used to read "50+ Mills Connected", "10K+ Looms Monitored" and
          "₹2Cr+ Revenue Tracked Monthly". None of it was true — nobody had paid
          yet. Facts about the product work just as hard and survive a question
          from a customer. */}
      <section className="px-4 sm:px-8 py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { value: "3", label: "Shifts tracked daily", icon: Wifi },
            { value: "1 tap", label: "To send a WhatsApp shift report", icon: Factory },
            { value: "CSV", label: "In and out — bring your Excel sheet", icon: Cog },
            { value: "₹2,999", label: "A month to start", icon: BarChart3 },
          ].map((stat, i) => (
            <div key={i} className="text-center lg:text-left">
              <div className="w-14 h-14 mx-auto lg:mx-0 mb-4 bg-gradient-to-br from-orange-100 to-amber-100 rounded-2xl flex items-center justify-center"><stat.icon className="w-7 h-7 text-[#E8820C]" /></div>
              <div className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight">{stat.value}</div>
              <div className="text-sm text-slate-600 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* WHO BUILDS THIS.
          A mill owner is being asked to put their production data into software
          made by someone they have never heard of. In this market that decision
          is personal, not technical — so this is a signed letter rather than a
          corporate "About Us", and it lives on the front page rather than on a
          separate one nobody clicks. */}
      <section id="about" className="px-4 sm:px-8 py-20 bg-white scroll-mt-16">
        <div className="max-w-3xl mx-auto">
          <p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Who builds this</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-8">
            One person, in {BUSINESS.city}.
          </h2>

          <div className="space-y-5 text-lg text-slate-700 leading-relaxed">
            <p>
              My name is <b className="text-[#0F1624]">{BUSINESS.proprietor}</b>. I am a textile
              engineering student in {BUSINESS.city}, and I built {BUSINESS.product} myself.
            </p>
            <p>
              In most mills here, a shift&apos;s production is still written in a register. Metres,
              defects, loom numbers — filled in by the supervisor, carried to the office, typed into
              Excel on Monday if somebody has the time. By the time a loom running 4% defects appears
              in a report, it has been running that way for a week. That is a week of fabric you
              cannot sell at full price, and nobody was hiding it. The number simply arrived late.
            </p>
            <p>
              Everything sold to fix this seems to be built for a factory ten times the size, priced
              in lakhs, and installed by a consultant who has never stood next to a loom. So the
              register stays. I thought the gap was worth closing with something a mill of twenty-five
              looms could actually afford and a supervisor would actually use.
            </p>
          </div>

          <div className="my-10 p-6 rounded-2xl border border-slate-200 bg-slate-50">
            <h3 className="font-bold text-[#0F1624] mb-4">What it does not do</h3>
            <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
              {DOES_NOT.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                  <X className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5 text-lg text-slate-700 leading-relaxed">
            <h3 className="text-2xl font-bold text-[#0F1624]">Where this is today</h3>
            <p>
              {BUSINESS.product} is live and working, and I am looking for the first mills to use it.
              I am not going to tell you fifty mills are already running on it — they are not. You
              would find out, and then nothing else I said would count either.
            </p>
            <p>
              What I will do is set it up with you. On a call we load your looms, your shifts and your
              first week of data together, so you are not left with an empty dashboard and a manual.
              Tell me what your supervisors actually need and it goes into the next version.
            </p>
            <p className="text-[#0F1624] font-semibold">
              Bring me last week&apos;s shift register. I will put it in and show you your own numbers.
              If it tells you nothing you did not already know, I will say so and stop.
            </p>
          </div>

          <div className="mt-10 p-6 rounded-2xl bg-[#0F1624]">
            <h3 className="text-white font-bold text-xl mb-1">Talk to me directly</h3>
            <p className="text-white/60 text-sm mb-5">
              There is no sales team and no ticket queue. It is me either way.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={`tel:${BUSINESS.phoneHref}`}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-[#E8820C] text-white rounded-xl font-semibold hover:bg-[#D4720A] transition-colors"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                {BUSINESS.phoneDisplay}
              </a>
              <a
                href={`mailto:${BUSINESS.email}`}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 border border-white/20 text-white rounded-xl font-semibold hover:bg-white/10 transition-colors"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                Email me
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="px-4 sm:px-8 py-20 bg-[#F8FAFC] scroll-mt-16">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Platform Capabilities</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Everything You Need to Run a Modern Mill</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">From shift entry to forecasting, in one place your supervisors will actually use.</p></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: BarChart3, title: "Live Shift Dashboard", desc: "Loom × shift output, metres and defect %, updated as the shift is entered. The current shift is front and centre; finished shifts move to History.", tag: "Basic" },
              { icon: Smartphone, title: "WhatsApp Shift Reports", desc: "Save who should get the numbers, then send the shift report to each of them in one tap. No chasing, no typing.", tag: "Basic" },
              { icon: Upload, title: "CSV Upload", desc: "Already keeping shift data in Excel? Upload the sheet and it becomes a live dashboard. Export back to CSV any time.", tag: "Basic" },
              { icon: Factory, title: "Shift Handover Log", desc: "What the outgoing supervisor leaves for the incoming one, written down and searchable instead of shouted across the floor.", tag: "Basic" },
              { icon: Award, title: "Quality Defect Tracking", desc: "Log defects by type — warp, weft, hole, stain, oil, broken yarn — with root cause, corrective action and open/closed status.", tag: "Basic" },
              { icon: Truck, title: "Inventory Stock Days", desc: "Yarn and consumable stock expressed as days remaining, with alerts when an item drops under a week.", tag: "Pro" },
              { icon: AlertTriangle, title: "History & Reports", desc: "Day, month and year reports by loom and by shift, with CSV export for your accountant.", tag: "Pro" },
              { icon: Cpu, title: "Production Forecasting", desc: "A linear trend and moving-average ensemble projects tomorrow's output and the week ahead from your own history.", tag: "Pro" },
            ].map((feature, i) => (
              <div key={i} className="group bg-white rounded-2xl border border-slate-200 p-6 hover:border-[#E8820C] hover:shadow-xl transition-all duration-300">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"><feature.icon className="w-6 h-6 text-[#E8820C]" /></div>
                <div className="flex items-center gap-2 mb-2"><span className="px-2 py-0.5 bg-orange-50 text-[#E8820C] text-xs font-semibold rounded-full">{feature.tag}</span></div>
                <h3 className="font-bold text-lg text-[#0F1624] mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="px-4 sm:px-8 py-20 bg-white scroll-mt-16">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Simple, Transparent Pricing</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Choose the Plan That Fits Your Mill</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">All plans include core dashboard, CSV upload, WhatsApp reports &amp; 1 company. Upgrade or downgrade any time.</p></div>
          <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {[
              { ...PLANS.basic, icon: Shield, color: "blue", highlights: ["Essential monitoring", "Perfect for small mills", "Quick setup"], cta: "Get started", popular: false },
              { ...PLANS.pro, icon: Zap, color: "orange", highlights: ["Advanced analytics", "For growing mills", "Historical insights"], cta: "Get Started", popular: true },
            ].map((plan: (typeof PLANS)["basic" | "pro"] & { icon: typeof Shield; color: string; highlights: string[]; cta: string; popular: boolean }, i: number) => (
              <div key={i} className={`relative rounded-2xl border p-6 bg-white transition-all duration-300 ${plan.popular ? "border-2 border-[#E8820C] shadow-xl ring-4 ring-orange-100" : "border-slate-200 hover:border-slate-300 hover:shadow-lg"}`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white text-xs font-bold rounded-full shadow-lg">Most Popular</div>}
                <div className="mb-6"><div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${plan.color === "blue" ? "bg-blue-100 text-blue-600" : "bg-orange-100 text-[#E8820C]"}`}><plan.icon className="w-6 h-6" /></div><h3 className="text-2xl font-bold text-[#0F1624]">{plan.name}</h3><div className="flex items-baseline gap-1 mt-2"><span className="text-4xl font-bold text-[#0F1624]">₹{plan.price.toLocaleString("en-IN")}</span><span className="text-slate-500">/month</span></div><p className="text-sm font-medium text-[#E8820C] mt-2">{plan.bestFor}</p><p className="text-xs text-slate-400 mt-1">30 days of access · No auto-renew</p></div>
                <ul className="space-y-2 mb-6">{plan.highlights.map((h, j) => (<li key={j} className="flex items-start gap-3 text-sm text-slate-600"><div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs ${plan.color === "blue" ? "bg-blue-500" : "bg-[#E8820C]"}`}><Check className="w-3.5 h-3.5" /></div><span>{h}</span></li>))}</ul>
                <div className="border-t border-slate-100 pt-6 mb-6"><h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Includes</h4><ul className="space-y-2">{plan.features.map((f) => (<li key={f} className="flex items-start gap-2 text-sm text-slate-600"><span className="flex-shrink-0 w-4 h-4 mt-0.5 text-[#E8820C]">✓</span><span>{f}</span></li>))}</ul></div>
                <Link href="/signup" className={`w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 text-center block ${plan.popular ? "bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white hover:from-[#D4720A] hover:to-[#C06008] shadow-lg hover:shadow-xl" : "bg-slate-100 text-[#0F1624] hover:bg-slate-200 border border-slate-200"}`}>{plan.cta}</Link>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 text-center mt-10">All prices in INR and final — the amount shown is the amount charged. Each payment covers 30 days and nothing renews automatically. Razorpay secure payments.</p>
        </div>
      </section>

      {/* SECURITY */}
      <section id="security" className="px-4 sm:px-8 py-20 bg-[#F8FAFC] scroll-mt-16">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Security</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Your Mill&apos;s Data Stays Your Mill&apos;s</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">Built on managed Postgres and Razorpay, so your production data and your card details are handled the same way a bank handles them.</p></div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Lock, label: "Encrypted end to end", desc: "TLS on every request, AES-256 at rest" },
              { icon: Shield, label: "Razorpay checkout", desc: "Card details never reach our servers" },
              { icon: Globe, label: "Per-mill isolation", desc: "Postgres row-level security on every table" },
              { icon: Award, label: "Managed infrastructure", desc: "Supabase Postgres, patched for you" },
            ].map((badge, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 text-center hover:border-slate-300 hover:shadow-lg transition-all"><div className="w-14 h-14 mx-auto mb-4 bg-orange-50 rounded-xl flex items-center justify-center"><badge.icon className="w-7 h-7 text-[#E8820C]" /></div><h3 className="font-semibold text-[#0F1624] mb-1">{badge.label}</h3><p className="text-sm text-slate-500">{badge.desc}</p></div>
            ))}
            <div className="md:col-span-2 lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200"><h3 className="font-semibold text-[#0F1624] mb-4 text-center">Additional Security Measures</h3><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-slate-600">{"AES-256 encryption at rest,TLS in transit on every request,Row-level security on every table,Per-company data isolation,Passwords hashed by Supabase Auth,Payments handled by Razorpay,We never store card details,Your data is exportable as CSV".split(",").map((item, i) => (<div key={i} className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /><span>{item}</span></div>))}</div></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="px-4 sm:px-8 py-20 bg-gradient-to-br from-[#0F1624] via-[#1a2332] to-[#0F1624] relative overflow-hidden scroll-mt-16">
        <div className="absolute inset-0 opacity-5"><div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.4%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')]" /></div>
        <div className="relative max-w-4xl mx-auto text-center"><h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight mb-6">Ready to see your own numbers?</h2><p className="text-white/70 text-lg mb-10 max-w-2xl mx-auto">I am onboarding the first mills one at a time, and I set the first week up with you. Tell me about your floor and I will show you what it looks like in Loomvex.</p><div className="flex flex-col sm:flex-row gap-4 justify-center"><Link href="/signup" className="px-8 py-4 bg-white text-[#0F1624] rounded-xl text-base font-semibold shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2">Get started <ArrowRight className="w-5 h-5" /></Link><a href={`tel:${BUSINESS.phoneHref}`} className="px-8 py-4 border-2 border-white/30 text-white rounded-xl text-base font-semibold hover:bg-white/10 hover:border-white/50 transition-all flex items-center justify-center gap-2"><Phone className="w-4 h-4" aria-hidden="true" /> {BUSINESS.phoneDisplay}</a></div><p className="text-white/40 text-sm mt-6">Or email <a href={`mailto:${BUSINESS.email}`} className="text-[#E8820C] hover:underline">{BUSINESS.email}</a></p></div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0F1624] px-4 sm:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 mb-10">
            <div className="lg:col-span-2"><Link href="/" className="flex items-center gap-2 mb-4"><div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base">L</div><span className="text-white font-bold text-xl">Loomvex</span></Link><p className="text-white/50 text-sm max-w-xs">Data science for the factory floor. Real-time production, defect and inventory analytics for Indian textile SMEs, with forecasting from your own history.</p><div className="flex gap-4 mt-6"><a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" aria-label="Portfolio" className="text-white/50 hover:text-white transition-colors"><Globe className="w-5 h-5" /></a><a href={`mailto:${BUSINESS.email}`} aria-label="Email" className="text-white/50 hover:text-white transition-colors"><Mail className="w-5 h-5" /></a><a href={`tel:${BUSINESS.phoneHref}`} aria-label="Phone" className="text-white/50 hover:text-white transition-colors"><Phone className="w-5 h-5" /></a></div></div>
            <div><h3 className="font-semibold text-white mb-4">Product</h3><ul className="space-y-2 text-sm text-white/50"><li><a href="#features" className="hover:text-white transition-colors">Features</a></li><li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li><li><a href="#security" className="hover:text-white transition-colors">Security</a></li></ul></div>
            <div><h3 className="font-semibold text-white mb-4">Company</h3><ul className="space-y-2 text-sm text-white/50"><li><a href="#about" className="hover:text-white transition-colors">Who builds this</a></li><li><Link href="/contact" className="hover:text-white transition-colors">Contact</Link></li><li><Link href="/login" className="hover:text-white transition-colors">Log in</Link></li><li><Link href="/signup" className="hover:text-white transition-colors">Sign up</Link></li></ul></div>
            {/* This column used to advertise Documentation, an API Reference, a Help
                Centre, a Blog and a Status Page. None of them exist, and every link
                went to "#". Support is a person answering email, so say that. */}
            <div><h3 className="font-semibold text-white mb-4">Support</h3><ul className="space-y-2 text-sm text-white/50"><li><a href={`mailto:${BUSINESS.email}`} className="hover:text-white transition-colors">Email support</a></li><li><a href={`tel:${BUSINESS.phoneHref}`} className="hover:text-white transition-colors">Call {BUSINESS.phoneDisplay}</a></li><li><Link href="/pricing" className="hover:text-white transition-colors">Plans &amp; renewal</Link></li><li><Link href="/refund" className="hover:text-white transition-colors">Refunds</Link></li></ul></div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4"><p className="text-white/40 text-sm">&copy; {new Date().getFullYear()} {BUSINESS.product} · {BUSINESS.tradingAs} · Proprietor: {BUSINESS.proprietor} · {BUSINESS.city}, {BUSINESS.state}, {BUSINESS.country}</p><div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-white/40">{POLICY_LINKS.map((l) => (<Link key={l.href} href={l.href} className="hover:text-white transition-colors">{l.label}</Link>))}</div></div>
        </div>
      </footer>
    </div>
  );
}
