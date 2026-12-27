import Link from "next/link";
import type { ReactNode } from "react";
import { BUSINESS, POLICY_LINKS } from "@/lib/business";

/** Shared chrome for the policy pages, so all five read as one document set. */
export function PolicyPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      <nav className="bg-[#0F1624] h-16 px-4 sm:px-6 flex items-center justify-between">
        <Link href="/home" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-gradient-to-br from-[#E8820C] to-[#D4720A] rounded-xl flex items-center justify-center text-white font-extrabold text-base">
            L
          </div>
          <span className="text-white font-bold text-lg tracking-tight">{BUSINESS.product}</span>
        </Link>
        <Link href="/pricing" className="text-white/70 hover:text-white text-sm font-medium">
          Plans
        </Link>
      </nav>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0F1624] tracking-tight mb-2">{title}</h1>
        <p className="text-sm text-slate-500 mb-8">Last updated {BUSINESS.lastUpdated}</p>
        {intro && <p className="text-lg text-slate-600 leading-relaxed mb-10">{intro}</p>}
        <div className="policy-body space-y-8 text-slate-700 leading-relaxed">{children}</div>

        <div className="mt-16 pt-8 border-t border-slate-200 text-sm text-slate-500">
          <p className="mb-2">
            Questions about this page? Email{" "}
            <a href={`mailto:${BUSINESS.email}`} className="text-[#E8820C] font-semibold hover:underline">
              {BUSINESS.email}
            </a>{" "}
            or call{" "}
            <a href={`tel:${BUSINESS.phoneHref}`} className="text-[#E8820C] font-semibold hover:underline">
              {BUSINESS.phoneDisplay}
            </a>
            .
          </p>
          <PolicyLinks />
        </div>
      </main>
    </div>
  );
}

/** Section heading, used by every policy page. */
export function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-bold text-[#0F1624] mb-3">{heading}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function PolicyLinks() {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {POLICY_LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="hover:text-[#0F1624] hover:underline">
          {l.label}
        </Link>
      ))}
    </div>
  );
}
