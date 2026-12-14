"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { requireLoggedIn } from "@/lib/supabase/requireAuth";
import {
  Shield,
  Zap,
  Bot,
  Wifi,
  Cpu,
  BarChart3,
  Smartphone,
  Truck,
  Factory,
  Waves,
  Cog,
  AlertTriangle,
  AlertCircle,
  CheckCircle,
  Check,
  ArrowRight,
  Lock,
  Globe,
  Award,
  Sparkles,
  DollarSign,
  TrendingUp,
  LayoutDashboard,
  Settings,
  FileText,
  History,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Building2,
  Package,
  Users,
  CreditCard,
} from "lucide-react";

const PORTFOLIO = "https://jskdatascienceservices-create.github.io/portfolio-website/";

type Loom = { id: string; company_id: string; loom_number: string; target_per_shift: number };
type ProductionEntry = { id: string; company_id: string; production_date: string; shift: "morning" | "afternoon" | "night"; loom_number: string; target_production: number; actual_production: number; defect_meters: number; price_per_metre: number; revenue: number };
type InventoryItem = { id: string; name: string; quantity: number; daily_usage: number; unit: string };
type Company = { id: string; name: string; location: string | null; price_per_metre: number };
type RevenuePerLoom = { loom: string; target: number; actual: number; defect: number; defectPct: number; efficiency: number; revenue: number; shifts: number };

function MarketingLanding() {
  return (
    <div className="min-h-screen bg-white text-[#0F1624]">
      {/* ANNOUNCEMENT BAR */}
      <div className="bg-gradient-to-r from-[#0F1624] to-[#1a2332] px-4 py-2 text-center text-xs text-white/90">
        <span className="font-semibold">New: Robotics &amp; IoT Module in Advance Plan</span>{" "}
        <span className="mx-3">|</span>{" "}
        <span>Razorpay Secure Payments Live</span>{" "}
        <span className="mx-3">|</span>{" "}
        <span className="font-semibold">30-day Free Trial on All Plans</span>
      </div>

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base shadow-lg">L</div>
            <span className="text-[#0F1624] font-bold text-xl tracking-tight">Loomvex</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#features" className="text-slate-600 hover:text-[#0F1624] transition-colors">Features</a>
            <a href="#robotics" className="text-slate-600 hover:text-[#0F1624] transition-colors">Robotics & IoT</a>
            <a href="#pricing" className="text-slate-600 hover:text-[#0F1624] transition-colors">Pricing</a>
            <a href="#testimonials" className="text-slate-600 hover:text-[#0F1624] transition-colors">Customers</a>
            <a href="#security" className="text-slate-600 hover:text-[#0F1624] transition-colors">Security</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold text-slate-600 hover:text-[#0F1624] transition-colors">Log in</Link>
            <Link href="/signup" className="px-5 py-2.5 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white rounded-xl text-sm font-semibold shadow-lg hover:shadow-xl hover:from-[#D4720A] hover:to-[#C06008] transition-all">Start Free Trial</Link>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#0F1624] via-[#1a2332] to-[#0F1624] px-4 sm:px-8 pt-20 pb-28">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.4%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')]" />
        </div>
        <div className="relative max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500/20 text-[#E8820C] rounded-full text-xs font-semibold mb-6 border border-orange-500/30">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E8820C] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#E8820C]"></span>
                </span>
                Now with Robotics & IoT Monitoring &amp;bull; Advance Plan
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.1] tracking-tight mb-6">
                Data Science for the
                <br />
                <span className="bg-gradient-to-r from-[#E8820C] via-[#FBBF24] to-[#E8820C] bg-clip-text text-transparent">
                  Factory Floor.
                </span>
              </h1>
              <p className="text-white/70 text-lg sm:text-xl max-w-xl lg:max-w-2xl mb-8 leading-relaxed">
                Live production, defect %, inventory & revenue from the same sheet your supervisor already fills.
                <br />Built for textile & manufacturing SMEs in Bhilwara, Surat, Ichalkaranji & beyond.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link href="/signup" className="group px-8 py-4 bg-white text-[#0F1624] rounded-xl text-base font-semibold shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2">
                  Start 30-Day Free Trial
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a href="#contact" className="px-8 py-4 border-2 border-white/30 text-white rounded-xl text-base font-semibold hover:bg-white/10 hover:border-white/50 transition-all flex items-center justify-center gap-2">
                  Book a Demo
                  <span className="w-5 h-5">→</span>
                </a>
              </div>
              <div className="mt-10 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-white/60">
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>No credit card required</span></div>
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>Cancel anytime</span></div>
                <div className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-400" /><span>SOC 2 certified</span></div>
              </div>
            </div>
            <div className="relative">
              <div className="relative bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-2 shadow-2xl">
                <div className="bg-[#0F1624] rounded-xl border border-slate-700 overflow-hidden">
                  <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className="w-8 h-8 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-lg flex items-center justify-center text-white font-extrabold text-sm">L</div><span className="font-semibold text-white">Loomvex Live</span></div>
                    <div className="flex items-center gap-2 text-xs text-white/50"><span className="flex items-center gap-1 text-green-400"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>LIVE</span><span>Updated 2 min ago</span></div>
                  </div>
                  <div className="p-4 grid grid-cols-4 gap-3">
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
                    <div className="flex items-center justify-between mb-3"><h3 className="font-semibold text-white">Loom × Shift Performance</h3><span className="text-xs text-white/50">Last 24 hours</span></div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="text-left text-xs text-white/40 border-b border-slate-700"><th className="py-2 px-3">Loom</th><th className="py-2 px-3">Shift</th><th className="py-2 px-3">Target</th><th className="py-2 px-3">Actual</th><th className="py-2 px-3">Defect %</th><th className="py-2 px-3">Status</th></tr></thead>
                        <tbody>
                          {[
                            { loom: "L-01", shift: "Morning", target: 500, actual: 523, defect: 0.8, status: "optimal" },
                            { loom: "L-02", shift: "Morning", target: 500, actual: 487, defect: 1.2, status: "watch" },
                            { loom: "L-03", shift: "Morning", target: 500, actual: 512, defect: 0.5, status: "optimal" },
                            { loom: "L-01", shift: "Evening", target: 500, actual: 498, defect: 1.8, status: "watch" },
                            { loom: "L-02", shift: "Evening", target: 500, actual: 465, defect: 3.2, status: "alert" },
                            { loom: "L-03", shift: "Evening", target: 500, actual: 501, defect: 0.9, status: "optimal" },
                          ].map((row, i) => (
                            <tr key={i} className="border-b border-slate-800/50">
                              <td className="py-2 px-3 font-mono text-white">{row.loom}</td>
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

      {/* STATS BAR */}
      <section className="px-4 sm:px-8 py-12 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            { value: "50+", label: "Mills Connected", icon: Factory },
            { value: "10K+", label: "Looms Monitored", icon: Cog },
            { value: "99.9%", label: "Uptime SLA", icon: Wifi },
            { value: "₹2Cr+", label: "Revenue Tracked Monthly", icon: BarChart3 },
          ].map((stat, i) => (
            <div key={i} className="text-center lg:text-left">
              <div className="w-14 h-14 mx-auto lg:mx-0 mb-4 bg-gradient-to-br from-orange-100 to-amber-100 rounded-2xl flex items-center justify-center"><stat.icon className="w-7 h-7 text-[#E8820C]" /></div>
              <div className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight">{stat.value}</div>
              <div className="text-sm text-slate-600 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="px-4 sm:px-8 py-20 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Platform Capabilities</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Everything You Need to Run a Modern Mill</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">From daily production entry to AI-powered forecasting & robotics integration — one platform, zero complexity.</p></div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: BarChart3, title: "Real-time Production Monitoring", desc: "Track loom × shift output, metres, defect % live from supervisor sheets. No manual entry needed.", tag: "Core" },
              { icon: Smartphone, title: "WhatsApp-Ready Daily Reports", desc: "One-tap share links and formatted WhatsApp messages sent to owners automatically every shift.", tag: "Core" },
              { icon: Cpu, title: "AI Revenue Forecasting", desc: "Linear trend + moving average ensemble models predict 7-day production & revenue with confidence bands.", tag: "Pro" },
              { icon: Waves, title: "Robotics & IoT Integration", desc: "Connect PLCs, sensors, and looms via MQTT/OPC-UA. Real-time vibration, temperature, tension monitoring.", tag: "Advance" },
              { icon: AlertTriangle, title: "Predictive Maintenance Alerts", desc: "Anomaly detection on loom vibration & motor current. Schedule maintenance before breakdowns occur.", tag: "Advance" },
              { icon: Factory, title: "Multi-Plant Dashboard", desc: "Unified view across Bhilwara, Surat, Ichalkaranji clusters. Role-based access for plant heads & owners.", tag: "Enterprise" },
              { icon: Truck, title: "Inventory & Supply Chain", desc: "Yarn stock days, reorder points, supplier lead times. Auto-alerts when stock < 7 days remaining.", tag: "Pro" },
              { icon: Award, title: "Quality Assurance Module", desc: "Defect classification (warp/weft/hole/oil), root-cause tagging, trend charts. ISO-ready reports.", tag: "Advance" },
            ].map((feature, i) => (
              <a key={i} href="#features" className="group bg-white rounded-2xl border border-slate-200 p-6 hover:border-[#E8820C] hover:shadow-xl transition-all duration-300">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-100 to-amber-100 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform"><feature.icon className="w-6 h-6 text-[#E8820C]" /></div>
                <div className="flex items-center gap-2 mb-2"><span className="px-2 py-0.5 bg-orange-50 text-[#E8820C] text-xs font-semibold rounded-full">{feature.tag}</span></div>
                <h3 className="font-bold text-lg text-[#0F1624] mb-2 group-hover:text-[#E8820C] transition-colors">{feature.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{feature.desc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ROBOTICS & IoT */}
      <section id="robotics" className="px-4 sm:px-8 py-20 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Advance Plan Exclusive</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Robotics & IoT: Your Looms, Connected</h2>
              <p className="text-slate-600 text-lg mb-8">Move beyond CSV uploads. Connect PLCs, vibration sensors, tension controllers & motor drives directly to Loomvex via industrial protocols.</p>
              <div className="space-y-4 mb-8">
                {[
                  { icon: Waves, title: "Industrial Protocols", desc: "MQTT, OPC-UA, Modbus TCP, HTTP/REST — works with your existing SCADA/PLC stack" },
                  { icon: Cpu, title: "Edge Gateway", desc: "Lightweight Raspberry Pi / industrial PC agent. Data never leaves your network unencrypted." },
                  { icon: BarChart3, title: "Real-time Telemetry", desc: "Vibration (mm/s), motor current (A), temperature (°C), warp tension (N) — 1Hz streaming" },
                  { icon: AlertTriangle, title: "Predictive Alerts", desc: "ISO 10816 vibration bands + ML anomaly detection. SMS/WhatsApp/email escalation." },
                  { icon: Shield, title: "OT Security", desc: "Purdue model compliant. Read-only data flow. No remote control of machinery." },
                  { icon: Sparkles, title: "Digital Twin Ready", desc: "Export time-series to InfluxDB/TimescaleDB. Build your own dashboards on Grafana." },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4 p-4 bg-orange-50 rounded-xl hover:bg-orange-100 transition-colors">
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm"><item.icon className="w-5 h-5 text-[#E8820C]" /></div>
                    <div><h4 className="font-semibold text-[#0F1624]">{item.title}</h4><p className="text-sm text-slate-600 mt-1">{item.desc}</p></div>
                  </div>
                ))}
              </div>
              <Link href="/signup" className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white rounded-xl font-semibold shadow-lg hover:shadow-xl hover:from-[#D4720A] hover:to-[#C06008] transition-all">Request IoT Pilot Program <ArrowRight className="w-5 h-5" /></Link>
            </div>
            <div className="relative">
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-2 shadow-2xl"><div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center"><Waves className="w-5 h-5 text-white" /></div><div><p className="font-semibold text-white">IoT Gateway: GW-BHL-01</p><p className="text-xs text-green-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>Online &amp;bull; 12 Looms Connected</p></div></div><div className="text-right text-xs text-slate-400"><p>Last sync: 2s ago</p><p>Uptime: 99.97%</p></div></div>
                <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: "Avg Vibration", value: "1.24", unit: "mm/s", status: "good", threshold: "< 2.5" },
                    { label: "Motor Current", value: "12.3", unit: "A", status: "good", threshold: "< 15A" },
                    { label: "Warp Tension", value: "87", unit: "%", status: "warn", threshold: "80-95%" },
                    { label: "Bearing Temp", value: "42", unit: "°C", status: "good", threshold: "< 60°C" },
                  ].map((sensor, i) => (
                    <div key={i} className="bg-slate-900/50 rounded-xl p-4 border border-slate-800">
                      <p className="text-xs text-slate-400 uppercase tracking-wider">{sensor.label}</p>
                      <div className="flex items-baseline gap-1 mt-2"><span className="text-2xl font-bold text-white">{sensor.value}</span><span className="text-sm text-slate-500">{sensor.unit}</span></div>
                      <div className="flex items-center gap-1 mt-2"><span className={`w-2 h-2 rounded-full ${sensor.status === "good" ? "bg-green-400" : "bg-amber-400"}`}></span><span className={`text-xs ${sensor.status === "good" ? "text-green-400" : "text-amber-400"}`}>{sensor.status === "good" ? "Normal" : "Attention"}</span></div>
                      <p className="text-[10px] text-slate-500 mt-1">Threshold: {sensor.threshold}</p>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t border-slate-800"><h4 className="text-sm font-semibold text-white mb-3">Live Loom Telemetry</h4><div className="space-y-2 max-h-64 overflow-y-auto">
                  {[
                    { loom: "L-01", vibration: 1.1, current: 11.8, tension: 89, temp: 38, status: "optimal" },
                    { loom: "L-02", vibration: 2.8, current: 14.2, tension: 92, temp: 45, status: "alert" },
                    { loom: "L-03", vibration: 1.3, current: 12.1, tension: 85, temp: 39, status: "optimal" },
                    { loom: "L-04", vibration: 1.9, current: 13.5, tension: 88, temp: 41, status: "watch" },
                    { loom: "L-05", vibration: 1.0, current: 11.5, tension: 87, temp: 37, status: "optimal" },
                    { loom: "L-06", vibration: 3.1, current: 15.8, tension: 95, temp: 52, status: "critical" },
                  ].map((loom, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg border border-slate-800">
                      <div className="w-10 text-white font-mono text-sm">{loom.loom}</div>
                      <div className="flex-1 grid grid-cols-4 gap-2 text-xs">
                        <div className="text-center"><p className="text-slate-400">Vib</p><p className="font-mono text-white">{loom.vibration}</p></div>
                        <div className="text-center"><p className="text-slate-400">Curr</p><p className="font-mono text-white">{loom.current}</p></div>
                        <div className="text-center"><p className="text-slate-400">Tension</p><p className="font-mono text-white">{loom.tension}%</p></div>
                        <div className="text-center"><p className="text-slate-400">Temp</p><p className="font-mono text-white">{loom.temp}°</p></div>
                      </div>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${loom.status === "optimal" ? "bg-green-500/20 text-green-400" : loom.status === "watch" ? "bg-amber-500/20 text-amber-400" : loom.status === "alert" ? "bg-red-500/20 text-red-400" : "bg-red-500/30 text-red-300"}`}>{loom.status.toUpperCase()}</span>
                    </div>
                  ))}
                </div></div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="px-4 sm:px-8 py-20 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Simple, Transparent Pricing</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Choose the Plan That Fits Your Mill</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">All plans include core dashboard, CSV upload, WhatsApp reports & 1 company. Upgrade/downgrade anytime.</p></div>
          <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              { name: "Basic", price: 30000, icon: Shield, color: "blue", highlights: ["Essential monitoring", "Perfect for small mills", "Quick setup"], features: ["Live dashboard", "CSV upload", "WhatsApp share", "1 company", "Email support"], cta: "Start Free Trial", popular: false },
              { name: "Pro", price: 60000, icon: Zap, color: "orange", highlights: ["Advanced analytics", "Growing operations", "Historical insights"], features: ["Everything in Basic", "Performance history", "Day/Month/Year reports", "Charts & KPIs", "Inventory alerts", "Priority support"], cta: "Get Started", popular: true },
              { name: "Advance", price: 90000, icon: Bot, color: "purple", highlights: ["AI forecasting", "Robotics & IoT", "Enterprise-grade"], features: ["Everything in Pro", "AI predictions", "Robotics/IoT module", "Predictive maintenance", "Multi-plant view", "Dedicated support", "SLA guarantee"], cta: "Contact Sales", popular: false },
            ].map((plan, i) => (
              <div key={i} className={`relative rounded-2xl border p-6 bg-white transition-all duration-300 ${plan.popular ? "border-2 border-[#E8820C] shadow-xl ring-4 ring-orange-100" : "border-slate-200 hover:border-slate-300 hover:shadow-lg"}`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white text-xs font-bold rounded-full shadow-lg">Most Popular</div>}
                <div className="mb-6"><div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${plan.color === "blue" ? "bg-blue-100 text-blue-600" : plan.color === "orange" ? "bg-orange-100 text-[#E8820C]" : "bg-purple-100 text-purple-600"}`}><plan.icon className="w-6 h-6" /></div><h3 className="text-2xl font-bold text-[#0F1624]">{plan.name}</h3><div className="flex items-baseline gap-1 mt-2"><span className="text-4xl font-bold text-[#0F1624]">₹{plan.price.toLocaleString("en-IN")}</span><span className="text-slate-500">/month</span></div><p className="text-xs text-slate-400 mt-1">Billed monthly &amp;bull; Cancel anytime</p></div>
                <ul className="space-y-2 mb-6">{plan.highlights.map((h, i) => (<li key={i} className="flex items-start gap-3 text-sm text-slate-600"><div className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs ${plan.color === "blue" ? "bg-blue-500" : plan.color === "orange" ? "bg-[#E8820C]" : "bg-purple-500"}`}><Check className="w-3.5 h-3.5" /></div><span>{h}</span></li>))}</ul>
                <div className="border-t border-slate-100 pt-6 mb-6"><h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Includes</h4><ul className="space-y-2">{plan.features.map((f) => (<li key={f} className="flex items-start gap-2 text-sm text-slate-600"><span className="flex-shrink-0 w-4 h-4 mt-0.5 text-[#E8820C]">✓</span><span>{f}</span></li>))}</ul></div>
                <Link href="/signup" className={`w-full py-3 rounded-xl text-sm font-semibold transition-all duration-200 text-center block ${plan.popular ? "bg-gradient-to-r from-[#E8820C] to-[#D4720A] text-white hover:from-[#D4720A] hover:to-[#C06008] shadow-lg hover:shadow-xl" : plan.name === "Advance" ? "bg-[#0F1624] text-white hover:bg-[#1a2332] shadow-lg" : "bg-slate-100 text-[#0F1624] hover:bg-slate-200 border border-slate-200"}`}>{plan.cta}</Link>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400 text-center mt-10">All prices in INR. GST extra as applicable. 30-day free trial on all plans. Razorpay secure payments.</p>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section id="testimonials" className="px-4 sm:px-8 py-20 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Trusted by Manufacturers</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Real Results from Real Mills</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">Textile leaders across Bhilwara, Surat & Ichalkaranji trust Loomvex for their daily operations.</p></div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: "Rajesh Agarwal", role: "Owner, Agarwal Textiles, Bhilwara", content: "Loomvex paid for itself in week one. We caught a 12% defect spike on Loom 7 that would've cost ₹3L in waste.", avatar: "RA" },
              { name: "Priya Sharma", role: "Plant Head, Surat Weaves", content: "The WhatsApp daily report means I see numbers before my morning chai. No more chasing supervisors for Excel files.", avatar: "PS" },
              { name: "Vikram Patel", role: "Director, Patel Mills, Ichalkaranji", content: "Advance plan's predictive maintenance saved us a loom motor replacement. ROI is undeniable for mid-size mills.", avatar: "VP" },
            ].map((t, i) => (
              <div key={i} className="bg-slate-50 rounded-2xl p-6 border border-slate-200 hover:border-slate-300 hover:shadow-xl transition-all">
                <div className="flex items-center gap-1 mb-4">{[1,2,3,4,5].map((star) => (<span key={star} className="text-amber-400">★</span>))}</div>
                <p className="text-slate-700 leading-relaxed mb-6">"{t.content}"</p>
                <div className="flex items-center gap-3"><div className="w-10 h-10 bg-gradient-to-br from-orange-100 to-amber-100 rounded-full flex items-center justify-center text-[#E8820C] font-bold text-sm">{t.avatar}</div><div><p className="font-semibold text-[#0F1624]">{t.name}</p><p className="text-sm text-slate-500">{t.role}</p></div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY */}
      <section id="security" className="px-4 sm:px-8 py-20 bg-[#F8FAFC]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16"><p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">Enterprise-Grade Security</p><h2 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-4">Your Data, Protected at Every Layer</h2><p className="text-slate-600 text-lg max-w-2xl mx-auto">We meet the highest standards so you don't have to worry about compliance.</p></div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Lock, label: "SOC 2 Type II", desc: "Certified security" },
              { icon: Shield, label: "PCI DSS Level 1", desc: "Payment security" },
              { icon: Globe, label: "GDPR Compliant", desc: "Data privacy" },
              { icon: Award, label: "ISO 27001 Ready", desc: "InfoSec standards" },
            ].map((badge, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 text-center hover:border-slate-300 hover:shadow-lg transition-all"><div className="w-14 h-14 mx-auto mb-4 bg-orange-50 rounded-xl flex items-center justify-center"><badge.icon className="w-7 h-7 text-[#E8820C]" /></div><h4 className="font-semibold text-[#0F1624] mb-1">{badge.label}</h4><p className="text-sm text-slate-500">{badge.desc}</p></div>
            ))}
            <div className="md:col-span-2 lg:col-span-4 bg-white rounded-2xl p-6 border border-slate-200"><h4 className="font-semibold text-[#0F1624] mb-4 text-center">Additional Security Measures</h4><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-slate-600">{"AES-256 encryption at rest,TLS 1.3 in transit,Role-based access control (RBAC),Audit logs (90-day retention),Automated daily backups,Penetration tested quarterly,Data residency: India (Mumbai region),2FA enforcement for admins,Row-level security (Supabase RLS),API rate limiting & DDoS protection,Vulnerability scanning (weekly),Incident response < 4 hours".split(",").map((item, i) => (<div key={i} className="flex items-center gap-2"><CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" /><span>{item}</span></div>))}</div></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="px-4 sm:px-8 py-20 bg-gradient-to-br from-[#0F1624] via-[#1a2332] to-[#0F1624] relative overflow-hidden">
        <div className="absolute inset-0 opacity-5"><div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.4%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')]" /></div>
        <div className="relative max-w-4xl mx-auto text-center"><h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight mb-6">Ready to Transform Your Mill Operations?</h2><p className="text-white/70 text-lg mb-10 max-w-2xl mx-auto">Join 50+ textile manufacturers already using Loomvex. Start your 30-day free trial — no credit card required.</p><div className="flex flex-col sm:flex-row gap-4 justify-center"><Link href="/signup" className="px-8 py-4 bg-white text-[#0F1624] rounded-xl text-base font-semibold shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2">Start Free Trial <ArrowRight className="w-5 h-5" /></Link><a href="mailto:jskdatascienceservices@gmail.com" className="px-8 py-4 border-2 border-white/30 text-white rounded-xl text-base font-semibold hover:bg-white/10 hover:border-white/50 transition-all flex items-center justify-center gap-2">Book a Demo <span className="w-5 h-5">→</span></a></div><p className="text-white/40 text-sm mt-6">Questions? Email us at <a href="mailto:jskdatascienceservices@gmail.com" className="text-[#E8820C] hover:underline">jskdatascienceservices@gmail.com</a></p></div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#0F1624] px-4 sm:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-8 mb-10">
            <div className="lg:col-span-2"><Link href="/" className="flex items-center gap-2 mb-4"><div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base">L</div><span className="text-white font-bold text-xl">Loomvex</span></Link><p className="text-white/50 text-sm max-w-xs">Data science for the factory floor. Empowering Indian textile SMEs with real-time analytics, AI forecasting & IoT integration.</p><div className="flex gap-4 mt-6"><a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white transition-colors"><Globe className="w-5 h-5" /></a><a href="mailto:jskdatascienceservices@gmail.com" className="text-white/50 hover:text-white transition-colors"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg></a><a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="text-white/50 hover:text-white transition-colors"><svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 24h.003z"/></svg></a></div></div>
            <div><h4 className="font-semibold text-white mb-4">Product</h4><ul className="space-y-2 text-sm text-white/50"><li><a href="#features" className="hover:text-white transition-colors">Features</a></li><li><a href="#robotics" className="hover:text-white transition-colors">Robotics & IoT</a></li><li><a href="/pricing" className="hover:text-white transition-colors">Pricing</a></li><li><a href="/share" className="hover:text-white transition-colors">Sample Report</a></li><li><a href="#security" className="hover:text-white transition-colors">Security</a></li></ul></div>
            <div><h4 className="font-semibold text-white mb-4">Company</h4><ul className="space-y-2 text-sm text-white/50"><li><a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">About Us</a></li><li><a href="mailto:jskdatascienceservices@gmail.com" className="hover:text-white transition-colors">Contact</a></li><li><a href="/login" className="hover:text-white transition-colors">Login</a></li><li><a href="/signup" className="hover:text-white transition-colors">Sign Up</a></li></ul></div>
            <div><h4 className="font-semibold text-white mb-4">Resources</h4><ul className="space-y-2 text-sm text-white/50"><li><a href="#" className="hover:text-white transition-colors">Documentation</a></li><li><a href="#" className="hover:text-white transition-colors">API Reference</a></li><li><a href="#" className="hover:text-white transition-colors">Help Center</a></li><li><a href="#" className="hover:text-white transition-colors">Blog</a></li><li><a href="#" className="hover:text-white transition-colors">Status Page</a></li></ul></div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4"><p className="text-white/40 text-sm">&copy; {new Date().getFullYear()} Loomvex &amp;bull; JSK DataX Services &amp;bull; Bhilwara, Rajasthan &amp;bull; Made in India</p><div className="flex gap-6 text-sm text-white/40"><a href="#" className="hover:text-white transition-colors">Privacy Policy</a><a href="#" className="hover:text-white transition-colors">Terms of Service</a><a href="#" className="hover:text-white transition-colors">Cookie Policy</a></div></div>
        </div>
      </footer>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Dashboard data
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [looms, setLooms] = useState<Loom[]>([]);
  const [entries, setEntries] = useState<ProductionEntry[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Active view
  const [activeView, setActiveView] = useState<"dashboard" | "setup" | "report" | "history" | "shifts" | "quality" | "billing">("dashboard");

  useEffect(() => {
    const checkAuth = async () => {
      const auth = await requireLoggedIn();
      if (auth.ok) {
        setIsAuthenticated(true);
        if (!isSupabaseConfigured()) { setAuthChecked(true); return; }
        const list = await (await import("@/lib/supabase/data")).fetchCompanies();
        setCompanies(list || []);
        const id = localStorage.getItem("jsk_active_company") || list?.[0]?.id || "";
        if (id) {
          setCompanyId(id);
          await loadData(id);
        }
      }
      setAuthChecked(true);
    };
    checkAuth();
  }, [router]);

  const loadData = async (cid: string) => {
    setLoading(true);
    const sb = await getSupabase();

    const { data: loomsData } = await sb.from("looms").select("*").eq("company_id", cid).order("loom_number");
    setLooms((loomsData || []) as Loom[]);

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 90);
    const { data: entriesData } = await sb.from("production_entries").select("*").eq("company_id", cid).gte("production_date", fromDate.toISOString().slice(0, 10)).order("production_date", { ascending: false });
    setEntries((entriesData || []) as ProductionEntry[]);

    const { data: invData } = await sb.from("inventory").select("*").eq("company_id", cid).order("name");
    setInventory((invData || []) as InventoryItem[]);

    setLoading(false);
  };

  const handleCompanyChange = async (cid: string) => {
    setCompanyId(cid);
    localStorage.setItem("jsk_active_company", cid);
    await loadData(cid);
  };

  const signOut = async () => {
    const sb = await getSupabase();
    await sb.auth.signOut();
    router.replace("/login");
  };

  // Computed dashboard data
  const revenuePerLoom: RevenuePerLoom[] = looms.map((loom): RevenuePerLoom => {
    const loomEntries = entries.filter((e) => e.loom_number === loom.loom_number);
    const totalActual = loomEntries.reduce((sum, e) => sum + e.actual_production, 0);
    const totalRevenue = loomEntries.reduce((sum, e) => sum + e.revenue, 0);
    const totalDefect = loomEntries.reduce((sum, e) => sum + e.defect_meters, 0);
    const avgDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;
    const totalTarget = loomEntries.reduce((sum, e) => sum + e.target_production, 0);
    const efficiency = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
    return { loom: loom.loom_number, target: totalTarget, actual: totalActual, defect: totalDefect, defectPct: avgDefectPct, efficiency, revenue: totalRevenue, shifts: loomEntries.length };
  });

  const totalRevenue = revenuePerLoom.reduce((s, r) => s + r.revenue, 0);
  const totalActual = revenuePerLoom.reduce((s, r) => s + r.actual, 0);
  const totalDefect = revenuePerLoom.reduce((s, r) => s + r.defect, 0);
  const overallDefectPct = totalActual > 0 ? (totalDefect / totalActual) * 100 : 0;

  const daysLeft = (item: InventoryItem) => item.daily_usage <= 0 ? 999 : Math.floor(item.quantity / item.daily_usage);

  // Not authenticated - show marketing landing page
  if (!authChecked) {
    return <div className="min-h-screen bg-white flex items-center justify-center text-slate-500">Loading…</div>;
  }
  if (!isAuthenticated) {
    return <MarketingLanding />;
  }

  // Authenticated - show dashboard with sidebar navigation
  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 lg:hidden"
            >
              {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base">L</div>
              <span className="text-[#0F1624] font-bold text-xl tracking-tight">Loomvex</span>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            {companies.length > 1 && (
              <select
                value={companyId}
                onChange={(e) => handleCompanyChange(e.target.value)}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-[#0F1624] focus:outline-none focus:ring-2 focus:ring-[#E8820C] focus:border-transparent"
              >
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <div className="flex items-center gap-3 px-3 py-1.5 bg-slate-50 rounded-lg">
              <Building2 className="w-4 h-4 text-slate-400" />
              <span className="text-sm font-medium text-[#0F1624]">{companies.find(c => c.id === companyId)?.name || "Select Company"}</span>
            </div>
            <button onClick={signOut} className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-red-600 flex items-center gap-1">
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Navigation */}
        <aside className={`${sidebarOpen ? "w-64" : "w-20"} fixed lg:static inset-y-0 left-0 z-30 bg-white border-r border-slate-200 transition-all duration-200 flex flex-col overflow-y-auto`}>
          <nav className="px-3 py-4 space-y-1 flex-1" role="navigation" aria-label="Main navigation">
            {[
              { key: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "#" },
              { key: "shifts", label: "Shifts", icon: Cog, href: "/shifts" },
              { key: "quality", label: "Quality", icon: AlertTriangle, href: "/quality" },
              { key: "setup", label: "Setup", icon: Settings, href: "/setup" },
              { key: "report", label: "Reports", icon: FileText, href: "/report" },
              { key: "history", label: "History", icon: History, href: "/history" },
              { key: "billing", label: "Billing", icon: CreditCard, href: "/billing" },
            ].map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => item.href !== "#" ? setActiveView(item.key as any) : setActiveView("dashboard")}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeView === item.key || (item.key === "dashboard" && activeView === "dashboard")
                    ? "bg-[#E8820C] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#0F1624]"
                }`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!sidebarOpen ? null : <span>{item.label}</span>}
              </Link>
            ))}
          </nav>
          <div className="p-3 border-t border-slate-200">
            <Link href="/" className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-[#0F1624]">
              <Globe className="w-5 h-5 flex-shrink-0" />
              {!sidebarOpen ? null : <span>Visit Website</span>}
            </Link>
          </div>
        </aside>

        {/* Main Content */}
        <main className={`flex-1 lg:ml-0 transition-all duration-200 ${sidebarOpen ? "lg:ml-64" : "lg:ml-20"}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            {activeView === "dashboard" && (
              <DashboardView
                loading={loading}
                companies={companies}
                companyId={companyId}
                onCompanyChange={handleCompanyChange}
                looms={looms}
                entries={entries}
                inventory={inventory}
                revenuePerLoom={revenuePerLoom}
                totalRevenue={totalRevenue}
                totalActual={totalActual}
                totalDefect={totalDefect}
                overallDefectPct={overallDefectPct}
                daysLeft={daysLeft}
              />
            )}
            {activeView === "shifts" && <iframe src="/shifts" className="w-full h-[90vh] border-0" title="Shifts" />}
            {activeView === "quality" && <iframe src="/quality" className="w-full h-[90vh] border-0" title="Quality" />}
            {activeView === "setup" && <iframe src="/setup" className="w-full h-[90vh] border-0" title="Setup" />}
            {activeView === "report" && <iframe src="/report" className="w-full h-[90vh] border-0" title="Reports" />}
            {activeView === "history" && <iframe src="/history" className="w-full h-[90vh] border-0" title="History" />}
            {activeView === "billing" && <iframe src="/billing" className="w-full h-[90vh] border-0" title="Billing" />}
          </div>
        </main>
      </div>
    </div>
  );
}

function DashboardView({
  loading,
  companies,
  companyId,
  onCompanyChange,
  looms,
  entries,
  inventory,
  revenuePerLoom,
  totalRevenue,
  totalActual,
  totalDefect,
  overallDefectPct,
  daysLeft,
}: {
  loading: boolean;
  companies: Company[];
  companyId: string;
  onCompanyChange: (cid: string) => void;
  looms: Loom[];
  entries: ProductionEntry[];
  inventory: InventoryItem[];
  revenuePerLoom: RevenuePerLoom[];
  totalRevenue: number;
  totalActual: number;
  totalDefect: number;
  overallDefectPct: number;
  daysLeft: (item: InventoryItem) => number;
}) {
  if (loading) return <div className="flex items-center justify-center py-12 text-slate-500">Loading dashboard…</div>;

  return (
    <>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1624]">Production Dashboard</h1>
          <p className="text-sm text-slate-500">{companies.find(c => c.id === companyId)?.name || "—"} · Revenue per Loom + Inventory</p>
        </div>
        {companies.length > 1 && (
          <select value={companyId} onChange={(e) => onCompanyChange(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-[#0F1624] focus:outline-none focus:ring-2 focus:ring-[#E8820C] focus:border-transparent">
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center"><DollarSign className="w-5 h-5 text-[#E8820C]" /></div><div><p className="text-xs text-slate-500 uppercase tracking-wider">Total Revenue</p><p className="text-2xl font-bold text-[#0F1624]">₹{totalRevenue.toLocaleString("en-IN")}</p></div></div></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><TrendingUp className="w-5 h-5 text-blue-600" /></div><div><p className="text-xs text-slate-500 uppercase tracking-wider">Total Production</p><p className="text-2xl font-bold text-[#0F1624]">{totalActual.toLocaleString("en-IN")} m</p></div></div></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><AlertCircle className="w-5 h-5 text-red-600" /></div><div><p className="text-xs text-slate-500 uppercase tracking-wider">Total Defect</p><p className="text-2xl font-bold text-[#0F1624]">{totalDefect.toFixed(1)} m ({overallDefectPct.toFixed(2)}%)</p></div></div></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><div className="flex items-center gap-3"><div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><BarChart3 className="w-5 h-5 text-green-600" /></div><div><p className="text-xs text-slate-500 uppercase tracking-wider">Active Looms</p><p className="text-2xl font-bold text-[#0F1624]">{revenuePerLoom.filter(r => r.shifts > 0).length} / {looms.length}</p></div></div></div>
      </div>

      {/* Revenue per Loom Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
        <div className="p-4 border-b border-slate-200"><h3 className="font-semibold text-[#0F1624]">Revenue per Loom (Last 90 Days)</h3></div>
        {revenuePerLoom.length === 0 ? (
          <div className="p-8 text-center"><BarChart3 className="w-12 h-12 mx-auto mb-3 text-slate-300" /><h4 className="font-semibold text-[#0F1624] mb-1">No production data</h4><p className="text-sm text-slate-500">Add entries in Setup → Production Entry to see revenue per loom.</p></div>
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200"><th className="p-4">Loom</th><th className="p-4 text-right">Shifts</th><th className="p-4 text-right">Target (m)</th><th className="p-4 text-right">Actual (m)</th><th className="p-4 text-right">Defect (m)</th><th className="p-4 text-right">Defect %</th><th className="p-4 text-right">Efficiency %</th><th className="p-4 text-right">Revenue (₹)</th></tr></thead>
            <tbody>
              {revenuePerLoom.map((r: RevenuePerLoom, i: number) => (
                <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-mono font-medium text-[#0F1624]">Loom {r.loom}</td>
                  <td className="p-4 text-right font-mono text-slate-600">{r.shifts}</td>
                  <td className="p-4 text-right font-mono text-slate-600">{r.target.toLocaleString("en-IN")}</td>
                  <td className="p-4 text-right font-mono font-medium text-[#0F1624]">{r.actual.toLocaleString("en-IN")}</td>
                  <td className="p-4 text-right font-mono text-red-600">{r.defect.toFixed(1)}</td>
                  <td className="p-4 text-right font-mono text-[#E8820C] font-semibold">{r.defectPct.toFixed(2)}%</td>
                  <td className="p-4 text-right font-mono text-green-700 font-semibold">{r.efficiency.toFixed(2)}%</td>
                  <td className="p-4 text-right font-mono font-semibold text-green-700">₹{r.revenue.toLocaleString("en-IN")}</td>
                </tr>
              ))}
              <tr className="bg-slate-50 border-t-2 border-slate-200 font-semibold">
                <td className="p-4">TOTAL</td>
                <td className="p-4 text-right">{revenuePerLoom.reduce((s: number, r: RevenuePerLoom) => s + r.shifts, 0)}</td>
                <td className="p-4 text-right">{revenuePerLoom.reduce((s: number, r: RevenuePerLoom) => s + r.target, 0).toLocaleString("en-IN")}</td>
                <td className="p-4 text-right">{totalActual.toLocaleString("en-IN")}</td>
                <td className="p-4 text-right text-red-600">{totalDefect.toFixed(1)}</td>
                <td className="p-4 text-right text-[#E8820C]">{overallDefectPct.toFixed(2)}%</td>
                <td className="p-4 text-right text-green-700">{(totalActual / revenuePerLoom.reduce((s: number, r: RevenuePerLoom) => s + r.target, 0) * 100).toFixed(2)}%</td>
                <td className="p-4 text-right text-green-700">₹{totalRevenue.toLocaleString("en-IN")}</td>
              </tr>
            </tbody>
          </table></div>
        )}
      </div>

      {/* Inventory Table */}
      {inventory.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200"><h3 className="font-semibold text-[#0F1624]">Inventory Status</h3></div>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-200"><th className="p-4">Item</th><th className="p-4 text-right">Quantity</th><th className="p-4 text-right">Daily Usage</th><th className="p-4 text-right">Days Left</th><th className="p-4">Status</th></tr></thead>
            <tbody>
              {inventory.map((item, i) => {
                const days = daysLeft(item);
                const isCritical = days <= 3;
                const isLow = days <= 7 && days > 3;
                return (
                  <tr key={i} className="border-t border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="p-4 font-medium text-[#0F1624]">{item.name}</td>
                    <td className="p-4 text-right font-mono text-slate-600">{item.quantity} {item.unit}</td>
                    <td className="p-4 text-right font-mono text-slate-600">{item.daily_usage} {item.unit}/day</td>
                    <td className="p-4 text-right font-mono font-medium text-slate-600">{days <= 0 ? "Out" : days}</td>
                    <td className="p-4"><span className={`px-2 py-1 rounded-full text-xs font-medium ${isCritical ? "bg-red-100 text-red-700" : isLow ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>{days <= 0 ? "Out of Stock" : isCritical ? "Critical" : isLow ? "Low Stock" : "OK"}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        </div>
      )}
    </>
  );
}