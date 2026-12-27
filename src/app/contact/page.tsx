import type { Metadata } from "next";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { PolicyPage, Section } from "@/components/policy-page";
import { BUSINESS, LEGAL_NAME } from "@/lib/business";

export const metadata: Metadata = {
  title: "Contact Us · Loomvex",
  description: "How to reach the person who builds and runs Loomvex.",
};

export default function ContactPage() {
  return (
    <PolicyPage
      title="Contact Us"
      intro="Loomvex is run by one person, so you are not going through a ticket queue. Email or call and you reach the person who builds it."
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <a
          href={`mailto:${BUSINESS.email}`}
          className="flex items-start gap-3 p-5 rounded-2xl border border-slate-200 hover:border-[#E8820C] hover:shadow-lg transition-all"
        >
          <div className="w-11 h-11 flex-shrink-0 bg-orange-50 rounded-xl flex items-center justify-center">
            <Mail className="w-5 h-5 text-[#E8820C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#0F1624]">Email</div>
            <div className="text-sm text-slate-600 break-all">{BUSINESS.email}</div>
          </div>
        </a>

        <a
          href={`tel:${BUSINESS.phoneHref}`}
          className="flex items-start gap-3 p-5 rounded-2xl border border-slate-200 hover:border-[#E8820C] hover:shadow-lg transition-all"
        >
          <div className="w-11 h-11 flex-shrink-0 bg-orange-50 rounded-xl flex items-center justify-center">
            <Phone className="w-5 h-5 text-[#E8820C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#0F1624]">Phone</div>
            <div className="text-sm text-slate-600">{BUSINESS.phoneDisplay}</div>
          </div>
        </a>

        <div className="flex items-start gap-3 p-5 rounded-2xl border border-slate-200">
          <div className="w-11 h-11 flex-shrink-0 bg-orange-50 rounded-xl flex items-center justify-center">
            <MapPin className="w-5 h-5 text-[#E8820C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#0F1624]">Where we are</div>
            <div className="text-sm text-slate-600">
              {BUSINESS.city}, {BUSINESS.state}, {BUSINESS.country}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 p-5 rounded-2xl border border-slate-200">
          <div className="w-11 h-11 flex-shrink-0 bg-orange-50 rounded-xl flex items-center justify-center">
            <Clock className="w-5 h-5 text-[#E8820C]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#0F1624]">When</div>
            <div className="text-sm text-slate-600">Mon–Sat, 10am–7pm IST</div>
          </div>
        </div>
      </div>

      <Section heading="Business details">
        <p>
          {LEGAL_NAME}. Based in {BUSINESS.city}, {BUSINESS.state}, {BUSINESS.country}. This is the
          business that appears on your payment receipt.
        </p>
      </Section>

      <Section heading="What to expect">
        <p>
          We answer email within <b>2 working days</b>, and usually the same day. Anything that stops
          you working — you have paid and cannot get in, or production data is missing — is treated as
          urgent, so call rather than email.
        </p>
        <p>
          For a billing question, include the email address on the account and the Razorpay payment
          reference from your receipt. It saves a round trip.
        </p>
      </Section>

      <Section heading="Complaints">
        <p>
          If something has gone wrong and you are not happy with how we handled it, say so directly to{" "}
          {BUSINESS.proprietor} at the email or number above. There is no escalation ladder here — it
          is the same person either way, and we would rather hear it than not.
        </p>
      </Section>
    </PolicyPage>
  );
}
