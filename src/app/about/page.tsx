import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, ArrowRight, Check, X } from "lucide-react";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "Who builds Loomvex · Himanshu Khudriya",
  description:
    "Loomvex is built by one textile engineering student in Bhilwara. Who I am, why I built it, and what it does not do.",
};

/** What the software does, and — just as important — what it does not. */
const DOES = [
  "Shift entry on a phone, by the supervisor who already fills the register",
  "A live dashboard of the current shift: metres, defect %, revenue, target",
  "A WhatsApp report to whoever should get it, in one tap",
  "Defect alerts naming the loom and what to check before the next shift",
  "Yarn and consumable stock as days remaining, not as a number in a book",
  "Day, month and year reports, and CSV export for your accountant",
];

const DOES_NOT = [
  "It is not an ERP. It will not do your accounts, payroll or GST returns",
  "It does not connect to your looms. A person enters the shift, or you upload a CSV",
  "It does not replace your supervisor's judgement — it shows them the numbers sooner",
  "It cannot fix data nobody enters. If the register is not filled, there is nothing to show",
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      <nav className="bg-[#0F1624] h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
        <Link href="/home" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base">
            L
          </div>
          <span className="text-white font-bold text-lg tracking-tight">{BUSINESS.product}</span>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/pricing" className="text-white/70 hover:text-white font-medium">
            Plans
          </Link>
          <Link
            href="/signup"
            className="px-4 py-2 bg-[#E8820C] text-white rounded-xl font-semibold hover:bg-[#D4720A] transition-colors"
          >
            Get started
          </Link>
        </div>
      </nav>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <p className="text-[#E8820C] text-xs font-semibold tracking-widest uppercase mb-3">
          Who builds this
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-8">
          One person, in {BUSINESS.city}.
        </h1>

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

        <div className="grid sm:grid-cols-2 gap-6 my-12">
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50">
            <h2 className="font-bold text-[#0F1624] mb-4">What it does</h2>
            <ul className="space-y-3">
              {DOES.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-700">
                  <Check className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-600" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Saying this plainly is the point. Every vendor in this market
              promises everything; a mill owner has heard it before. */}
          <div className="p-6 rounded-2xl border border-slate-200">
            <h2 className="font-bold text-[#0F1624] mb-4">What it does not do</h2>
            <ul className="space-y-3">
              {DOES_NOT.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                  <X className="w-4 h-4 mt-0.5 flex-shrink-0 text-slate-400" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-5 text-lg text-slate-700 leading-relaxed">
          <h2 className="text-2xl font-bold text-[#0F1624]">Where this is today</h2>
          <p>
            {BUSINESS.product} is live and working, and I am looking for the first mills to use it.
            I am not going to tell you fifty mills are already running on it — they are not. You
            would find out, and then nothing else I said would count either.
          </p>
          <p>
            What I will do is set it up with you. On a call we load your looms, your shifts and your
            first week of data together, so you are not left with an empty dashboard and a manual.
          </p>
          <p className="text-[#0F1624] font-semibold">
            Bring me last week&apos;s shift register. I will put it in and show you your own numbers.
            If it tells you nothing you did not already know, I will say so and stop.
          </p>
        </div>

        <div className="my-12 p-6 rounded-2xl bg-[#0F1624]">
          <h2 className="text-white font-bold text-xl mb-1">Talk to me directly</h2>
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

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            href="/pricing"
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-[#0F1624] text-white rounded-xl font-semibold hover:bg-[#1a2332] transition-colors"
          >
            See the plans
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            href="/home"
            className="flex-1 flex items-center justify-center px-6 py-3.5 border border-slate-300 text-[#0F1624] rounded-xl font-semibold hover:bg-slate-50 transition-colors"
          >
            What it looks like
          </Link>
        </div>

        <p className="mt-10 pt-8 border-t border-slate-200 text-sm text-slate-500">
          {BUSINESS.proprietor} · {BUSINESS.tradingAs} · {BUSINESS.city}, {BUSINESS.state},{" "}
          {BUSINESS.country}
        </p>
      </main>
    </div>
  );
}
