import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
// Prices come from one place, so the front page can never advertise a number
// the payment server will refuse to charge.
import { PLANS } from "@/lib/plans";
import { BUSINESS, POLICY_LINKS } from "@/lib/business";
import { ArrowRight, Phone, Mail, Check } from "lucide-react";

export const metadata: Metadata = {
  title: "Himanshu Khudriya — I build Loomvex, for the mills of Bhilwara",
  description:
    "A textile engineering student in Bhilwara building Loomvex: the shift register your supervisor already fills, turned into live production, defect % and revenue before the shift ends.",
};

/** The ticker. Real sample telemetry, not invented mill names. */
const TICKER = [
  "LOOM L-01 · 523 M · 0.80% · OPTIMAL",
  "LOOM L-02 · 487 M · 1.20% · WATCH",
  "LOOM L-03 · 512 M · 0.50% · OPTIMAL",
  "SHIFT MORNING · 1,522 M · ₹22,830",
  "LOOM L-02 · 465 M · 3.20% · ALERT",
  "YARN 40s · 6 DAYS REMAINING",
  "WHATSAPP REPORT SENT · 3 RECIPIENTS",
];

const BUILT = [
  { n: "01", t: "Shift entry on a phone", d: "The supervisor who already fills the register fills this instead. Same numbers, same two minutes, at the loom." },
  { n: "02", t: "Live shift dashboard", d: "Metres, defect %, revenue and target for the shift that is running right now. Finished shifts move to History." },
  { n: "03", t: "WhatsApp reports", d: "Save who should get the numbers. One tap sends the shift report to all of them. No chasing, no typing." },
  { n: "04", t: "Defect alerts by loom", d: "Names the loom, the shift and the percentage, and says what to check before the next shift starts." },
  { n: "05", t: "CSV in and out", d: "Keeping shift data in Excel already? Upload the sheet and it becomes a dashboard. Export back any time." },
  { n: "06", t: "Yarn as days remaining", d: "Stock in days, not as a number in a book. It tells you when to reorder instead of when you ran out." },
  { n: "07", t: "Quality defect log", d: "Warp, weft, hole, stain, oil, broken yarn — with root cause, corrective action and open or closed." },
  { n: "08", t: "Day, month, year reports", d: "By loom and by shift, with CSV export your accountant can open without asking you anything." },
];

/** Saying this plainly is the point. Every vendor in this market promises
 *  everything, and a mill owner has heard it before. */
const DOES_NOT = [
  ["NOT AN ERP", "It will not do your accounts, payroll or GST returns."],
  ["NO LOOM WIRING", "It does not connect to your machines. A person enters the shift, or you upload a CSV."],
  ["NOT A REPLACEMENT", "It does not override your supervisor's judgement. It shows them the numbers sooner."],
  ["NO DATA, NO MAGIC", "It cannot fix what nobody enters. If the register is not filled, there is nothing to show."],
];

const SECURITY = [
  ["ENCRYPTION", "TLS in transit, AES-256 at rest"],
  ["ISOLATION", "Row-level security, per mill"],
  ["PAYMENTS", "Razorpay — no card ever reaches us"],
  ["YOUR DATA", "Exportable as CSV, any time"],
];

/** A small all-caps monospace label with a rule, used to open each section. */
function Marker({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 mb-8">
      <span className="font-mono text-xs text-[#E8820C]">[{n}]</span>
      <span className="font-mono text-xs tracking-[0.3em] uppercase text-white/40">{children}</span>
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#07090F] text-white selection:bg-[#E8820C] selection:text-black">
      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-[#07090F]/85 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-[#E8820C] rounded-lg flex items-center justify-center text-black font-extrabold text-base shrink-0">L</div>
            <span className="font-bold text-lg tracking-tight truncate">Loomvex</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 font-mono text-xs tracking-[0.2em] uppercase">
            <a href="#who" className="text-white/50 hover:text-[#E8820C] transition-colors">Who</a>
            <a href="#built" className="text-white/50 hover:text-[#E8820C] transition-colors">What</a>
            <a href="#price" className="text-white/50 hover:text-[#E8820C] transition-colors">Price</a>
            <a href="#talk" className="text-white/50 hover:text-[#E8820C] transition-colors">Talk</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link href="/login" className="hidden sm:inline-flex px-3 py-2 font-mono text-xs tracking-[0.15em] uppercase text-white/60 hover:text-white transition-colors">Log in</Link>
            <Link href="/signup" className="px-4 sm:px-5 py-2.5 bg-[#E8820C] text-black rounded-lg font-mono text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#FFA033] transition-colors">Get started</Link>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/10 lg:min-h-[calc(100vh-4rem)] lg:flex lg:items-center">
        <div className="absolute inset-0 grid-field opacity-60" aria-hidden="true" />
        <div className="absolute -top-40 -left-40 w-[36rem] h-[36rem] rounded-full bg-[#E8820C]/15 blur-[120px]" aria-hidden="true" />
        <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-16 items-center">
            {/* min-w-0 keeps the portrait from stretching this column past a
                phone screen — a grid track sizes to its widest item. */}
            <div className="min-w-0">
              <p className="font-mono text-[11px] sm:text-xs tracking-[0.3em] uppercase text-[#E8820C] mb-6">
                textile engineering · {BUSINESS.city.toLowerCase()} · est. 2026
              </p>
              <h1 className="font-bold uppercase leading-[0.85] tracking-[-0.03em] text-[clamp(2.75rem,12vw,6.5rem)]">
                Himanshu
                <br />
                <span className="text-[#E8820C]">Khudriya</span>
              </h1>
              <div className="h-px w-full bg-gradient-to-r from-[#E8820C] via-white/20 to-transparent my-8" />
              <p className="text-lg sm:text-xl text-white/70 leading-relaxed max-w-xl">
                I build <b className="text-white font-semibold">Loomvex</b> — the software that turns the
                shift register your supervisor already fills into live production, defect&nbsp;% and
                revenue, <span className="text-white">before the shift ends</span>.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 mt-10">
                <Link
                  href="/signup"
                  className="group flex items-center justify-center gap-2 px-7 py-4 bg-[#E8820C] text-black rounded-lg font-mono text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#FFA033] transition-colors"
                >
                  See the software
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </Link>
                <a
                  href={`tel:${BUSINESS.phoneHref}`}
                  className="flex items-center justify-center gap-2 px-7 py-4 border border-white/20 rounded-lg font-mono text-xs tracking-[0.15em] uppercase text-white hover:border-[#E8820C] hover:text-[#E8820C] transition-colors"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  {BUSINESS.phoneDisplay}
                </a>
              </div>
            </div>

            {/* PORTRAIT, framed as an instrument readout */}
            <div className="relative min-w-0 max-w-md w-full mx-auto lg:mx-0">
              <div className="relative aspect-square overflow-hidden rounded-xl border border-white/15 bg-white/5">
                <Image
                  src="/himanshu.jpg"
                  alt={`${BUSINESS.proprietor}, founder of ${BUSINESS.product}`}
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 28rem"
                  className="object-cover"
                />
                <div className="absolute inset-0 scanlines opacity-40 pointer-events-none" aria-hidden="true" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/10 to-transparent pointer-events-none" aria-hidden="true" />
                {/* scanner bar */}
                <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-[#E8820C]/25 to-transparent animate-sweep pointer-events-none" aria-hidden="true" />

                {/* live chip */}
                <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-black/60 backdrop-blur-sm border border-white/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8820C] animate-blip" aria-hidden="true" />
                  <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-white/80">Founder</span>
                </div>

                {/* readout */}
                <div className="absolute inset-x-0 bottom-0 px-4 pb-4 pt-14 grid grid-cols-3 gap-3 bg-gradient-to-t from-black via-black/75 to-transparent">
                  {[
                    ["Base", BUSINESS.city],
                    ["Builds", BUSINESS.product],
                    ["Reply", "Same day"],
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <div className="font-mono text-[9px] tracking-[0.2em] uppercase text-white/40">{k}</div>
                      <div className="font-mono text-[11px] text-white truncate">{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* corner brackets */}
              <span className="absolute -top-1 -left-1 w-7 h-7 border-t-2 border-l-2 border-[#E8820C]" aria-hidden="true" />
              <span className="absolute -top-1 -right-1 w-7 h-7 border-t-2 border-r-2 border-[#E8820C]" aria-hidden="true" />
              <span className="absolute -bottom-1 -left-1 w-7 h-7 border-b-2 border-l-2 border-[#E8820C]" aria-hidden="true" />
              <span className="absolute -bottom-1 -right-1 w-7 h-7 border-b-2 border-r-2 border-[#E8820C]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* TELEMETRY TICKER */}
      <div className="border-b border-white/10 bg-black/40 py-3 overflow-hidden">
        <div className="flex w-max animate-marquee" aria-hidden="true">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0">
              {TICKER.map((t, i) => (
                <span key={`${copy}-${i}`} className="flex items-center font-mono text-[11px] tracking-[0.18em] uppercase text-white/35 px-6">
                  <span className="w-1 h-1 rounded-full bg-[#E8820C] mr-6" />
                  {t}
                </span>
              ))}
            </div>
          ))}
        </div>
        <span className="sr-only">A sample of live mill telemetry: loom output in metres, defect percentages, shift totals and stock days.</span>
      </div>

      {/* [01] WHO — the founder's letter */}
      <section id="who" className="px-4 sm:px-8 py-20 sm:py-28 scroll-mt-16">
        <div className="max-w-3xl mx-auto">
          <Marker n="01">Who builds this</Marker>
          <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2rem,7vw,3.75rem)] mb-10">
            One person,
            <br />
            in {BUSINESS.city}.
          </h2>

          <div className="space-y-6 text-lg text-white/65 leading-relaxed">
            <p>
              My name is <b className="text-white font-semibold">{BUSINESS.proprietor}</b>. I am a
              textile engineering student in {BUSINESS.city}, and I built {BUSINESS.product} myself —
              the whole thing, which is why you are reading my name and not a company&apos;s.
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
              register stays. I thought the gap was worth closing with something a mill of
              twenty-five looms could actually afford, and a supervisor would actually use.
            </p>
          </div>

          {/* PULL QUOTE */}
          <blockquote className="my-14 pl-6 sm:pl-10 border-l-2 border-[#E8820C]">
            <p className="font-bold uppercase leading-[1.05] tracking-[-0.02em] text-[clamp(1.5rem,4.5vw,2.5rem)]">
              Bring me last week&apos;s shift register. I will put it in and show you your own
              numbers. If it tells you nothing you did not already know, I will say so and stop.
            </p>
            <footer className="mt-6 font-mono text-xs tracking-[0.25em] uppercase text-white/40">
              — {BUSINESS.proprietor}, {BUSINESS.city}
            </footer>
          </blockquote>

          <div className="space-y-6 text-lg text-white/65 leading-relaxed">
            <p>
              {BUSINESS.product} is live and working, and I am looking for the first mills to use it.
              I am not going to tell you fifty mills are already running on it — they are not. You
              would find out, and then nothing else I said would count either.
            </p>
            <p>
              What I will do is set it up with you. On a call we load your looms, your shifts and your
              first week of data together, so you are not left with an empty dashboard and a manual.
              Tell me what your supervisors actually need and it goes into the next version. There is
              no account manager in between.
            </p>
          </div>
        </div>
      </section>

      {/* [02] WHAT I BUILT */}
      <section id="built" className="px-4 sm:px-8 py-20 sm:py-28 border-t border-white/10 scroll-mt-16">
        <div className="max-w-7xl mx-auto">
          <Marker n="02">What I built</Marker>
          <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2rem,7vw,3.75rem)] mb-14 max-w-3xl">
            Eight things,
            <br />
            <span className="text-[#E8820C]">done properly.</span>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden">
            {BUILT.map((f) => (
              <div key={f.n} className="bg-[#07090F] p-6 hover:bg-white/[0.04] transition-colors">
                <div className="font-mono text-xs text-[#E8820C] mb-4">{f.n}</div>
                <h3 className="font-semibold text-lg mb-2 leading-snug">{f.t}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* [03] WHAT IT DOES NOT DO */}
      <section className="px-4 sm:px-8 py-20 sm:py-28 border-t border-white/10">
        <div className="max-w-5xl mx-auto">
          <Marker n="03">What it does not do</Marker>
          <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2rem,7vw,3.75rem)] mb-6 max-w-3xl">
            The limits,
            <br />
            said first.
          </h2>
          <p className="text-white/50 text-lg mb-12 max-w-2xl leading-relaxed">
            You have been pitched before. Here is what this will not do for you, so you can decide
            now instead of three months in.
          </p>
          <dl className="grid sm:grid-cols-2 gap-x-12">
            {DOES_NOT.map(([k, v]) => (
              <div key={k} className="py-6 border-t border-white/10">
                <dt className="font-mono text-xs tracking-[0.2em] uppercase text-[#E8820C] mb-2">{k}</dt>
                <dd className="text-white/60 leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* [04] PRICE */}
      <section id="price" className="px-4 sm:px-8 py-20 sm:py-28 border-t border-white/10 scroll-mt-16">
        <div className="max-w-5xl mx-auto">
          <Marker n="04">Price</Marker>
          <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2rem,7vw,3.75rem)] mb-6">
            Two plans.
            <br />
            <span className="text-[#E8820C]">No lock-in.</span>
          </h2>
          <p className="text-white/50 text-lg mb-14 max-w-2xl leading-relaxed">
            Each payment covers 30 days. Nothing renews automatically — you decide again every month,
            which is the only honest way to sell something unproven.
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              { ...PLANS.basic, popular: false },
              { ...PLANS.pro, popular: true },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-xl border p-7 ${plan.popular ? "border-[#E8820C] bg-[#E8820C]/[0.06]" : "border-white/15 bg-white/[0.02]"}`}
              >
                {plan.popular && (
                  <div className="absolute -top-2.5 left-7 px-2.5 py-1 bg-[#E8820C] text-black font-mono text-[10px] tracking-[0.2em] uppercase font-bold rounded">
                    Most mills
                  </div>
                )}
                <h3 className="font-mono text-xs tracking-[0.25em] uppercase text-white/50">{plan.name}</h3>
                <div className="flex items-baseline gap-2 mt-3">
                  <span className="text-5xl font-bold tracking-tight">₹{plan.price.toLocaleString("en-IN")}</span>
                  <span className="font-mono text-xs text-white/40">/ 30 days</span>
                </div>
                <p className="text-sm text-[#E8820C] mt-3">{plan.bestFor}</p>
                <ul className="space-y-2.5 mt-7 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-white/60">
                      <Check className="w-4 h-4 mt-0.5 shrink-0 text-[#E8820C]" aria-hidden="true" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className={`block text-center py-3.5 rounded-lg font-mono text-xs tracking-[0.15em] uppercase font-bold transition-colors ${plan.popular ? "bg-[#E8820C] text-black hover:bg-[#FFA033]" : "border border-white/20 text-white hover:border-[#E8820C] hover:text-[#E8820C]"}`}
                >
                  Get started
                </Link>
              </div>
            ))}
          </div>
          <p className="font-mono text-[11px] tracking-[0.1em] text-white/30 mt-8 leading-relaxed">
            All prices in INR and final — the amount shown is the amount charged. Razorpay secure payments.
          </p>

          {/* security, as a spec row rather than a section */}
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/10 border border-white/10 rounded-xl overflow-hidden mt-14">
            {SECURITY.map(([k, v]) => (
              <div key={k} className="bg-[#07090F] p-5">
                <dt className="font-mono text-[10px] tracking-[0.2em] uppercase text-white/40 mb-1.5">{k}</dt>
                <dd className="text-sm text-white/70">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* [05] TALK */}
      <section id="talk" className="relative px-4 sm:px-8 py-20 sm:py-28 border-t border-white/10 overflow-hidden scroll-mt-16">
        <div className="absolute inset-0 grid-field opacity-50" aria-hidden="true" />
        <div className="absolute -bottom-40 -right-40 w-[32rem] h-[32rem] rounded-full bg-[#E8820C]/15 blur-[120px]" aria-hidden="true" />
        <div className="relative max-w-3xl mx-auto text-center">
          <Marker n="05">Talk to me</Marker>
          <h2 className="font-bold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2rem,7vw,4rem)] mb-6">
            Ready to see
            <br />
            <span className="text-[#E8820C]">your own numbers?</span>
          </h2>
          <p className="text-white/55 text-lg mb-10 max-w-xl mx-auto leading-relaxed">
            There is no sales team and no ticket queue. You get me either way — so call, and bring
            last week&apos;s register.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`tel:${BUSINESS.phoneHref}`}
              className="flex items-center justify-center gap-2 px-7 py-4 bg-[#E8820C] text-black rounded-lg font-mono text-xs tracking-[0.15em] uppercase font-bold hover:bg-[#FFA033] transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              {BUSINESS.phoneDisplay}
            </a>
            <a
              href={`mailto:${BUSINESS.email}`}
              className="flex items-center justify-center gap-2 px-7 py-4 border border-white/20 rounded-lg font-mono text-xs tracking-[0.15em] uppercase text-white hover:border-[#E8820C] hover:text-[#E8820C] transition-colors"
            >
              <Mail className="w-4 h-4" aria-hidden="true" />
              Email me
            </a>
          </div>
          <div className="mt-12">
            <Link
              href="/signup"
              className="group inline-flex items-center gap-2 font-mono text-xs tracking-[0.2em] uppercase text-white/50 hover:text-white transition-colors"
            >
              Or create an account and look around
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 px-4 sm:px-8 py-12">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-8 mb-10">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#E8820C] rounded-lg flex items-center justify-center text-black font-extrabold">L</div>
              <span className="font-bold text-lg tracking-tight">{BUSINESS.product}</span>
            </Link>
            <div className="flex flex-wrap gap-x-7 gap-y-3 font-mono text-xs tracking-[0.15em] uppercase text-white/40">
              <a href="#who" className="hover:text-white transition-colors">Who</a>
              <a href="#built" className="hover:text-white transition-colors">What</a>
              <Link href="/pricing" className="hover:text-white transition-colors">Plans</Link>
              <Link href="/contact" className="hover:text-white transition-colors">Contact</Link>
              <Link href="/login" className="hover:text-white transition-colors">Log in</Link>
              <Link href="/signup" className="hover:text-white transition-colors">Sign up</Link>
            </div>
          </div>
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
            <p className="text-white/35 text-sm leading-relaxed">
              &copy; {new Date().getFullYear()} {BUSINESS.product} · {BUSINESS.tradingAs} · Proprietor:{" "}
              {BUSINESS.proprietor} · {BUSINESS.city}, {BUSINESS.state}, {BUSINESS.country}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/35">
              {POLICY_LINKS.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-white transition-colors">
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
