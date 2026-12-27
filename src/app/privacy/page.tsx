import type { Metadata } from "next";
import { PolicyPage, Section } from "@/components/policy-page";
import { BUSINESS, LEGAL_NAME } from "@/lib/business";

export const metadata: Metadata = {
  title: "Privacy Policy · Loomvex",
  description: "What Loomvex collects from your mill, why, and who else can see it.",
};

export default function PrivacyPolicyPage() {
  return (
    <PolicyPage
      title="Privacy Policy"
      intro="Your mill's production numbers are commercially sensitive. This page says exactly what we hold, why we hold it, and who can see it. It describes what the software actually does, not what we would like it to do."
    >
      <Section heading="Who we are">
        <p>
          {BUSINESS.product} is operated by {LEGAL_NAME}, based in {BUSINESS.city}, {BUSINESS.state},{" "}
          {BUSINESS.country}. For anything on this page, write to{" "}
          <a href={`mailto:${BUSINESS.email}`} className="text-[#E8820C] font-semibold hover:underline">
            {BUSINESS.email}
          </a>{" "}
          or call {BUSINESS.phoneDisplay}.
        </p>
      </Section>

      <Section heading="What we collect">
        <p>Two kinds of information, and nothing else.</p>
        <p>
          <b>About you.</b> Your name, email address and the company name you register. Your password
          is never stored — only a one-way hash held by our authentication provider, which we cannot
          reverse. We record the time of each sign-in so you can spot a login you did not make.
        </p>
        <p>
          <b>About your mill.</b> Whatever you or your supervisors enter: looms and their targets,
          production by loom and shift, metres and defect metres, quality defects and their causes,
          shift handover notes, inventory items and usage, and the phone numbers you save for
          WhatsApp reports.
        </p>
        <p>
          We do not use tracking pixels, advertising networks or third-party analytics. We do not buy
          or sell data about you.
        </p>
      </Section>

      <Section heading="Card details">
        <p>
          We never see them. Payments run through Razorpay&apos;s own checkout, which collects card,
          UPI and netbanking details directly. What reaches us is a payment reference, the amount and
          whether it succeeded. There is no card number anywhere in our systems to lose.
        </p>
      </Section>

      <Section heading="Who can see your data">
        <p>
          <b>Other mills cannot.</b> Every table is protected by database row-level security keyed to
          your company. A signed-in user of another mill querying our database directly gets nothing
          back — the restriction is enforced by the database itself, not by the app asking politely.
        </p>
        <p>
          <b>We can.</b> As the operator, {BUSINESS.proprietor} can access the database for support
          and for fixing faults. We look only when there is a reason to — a problem you have reported,
          or a fault we are investigating.
        </p>
        <p>
          <b>Anyone you send a report to.</b> WhatsApp reports leave our system when you send them. We
          build the message; your phone sends it. We have no control over what happens to it after
          that, so be careful who you add to the recipient list.
        </p>
      </Section>

      <Section heading="The companies we rely on">
        <p>
          <b>Supabase</b> hosts the database and handles sign-in. <b>Vercel</b> hosts the website.{" "}
          <b>Razorpay</b> processes payments and is regulated by the Reserve Bank of India. Account
          emails, such as a password reset, are sent over Google&apos;s mail servers.
        </p>
        <p>
          These providers operate infrastructure outside India, so your data may be stored or
          processed outside the country. Each is bound by its own contractual and security
          obligations to us.
        </p>
      </Section>

      <Section heading="How long we keep it">
        <p>
          <b>Your production history outlives your subscription.</b> If your plan lapses the dashboard
          locks, but nothing is deleted — your looms, production, inventory, defects and handovers
          stay exactly as they were, and renewing brings them straight back. We did this deliberately:
          losing a year of shift records because an invoice was missed would be the wrong outcome.
        </p>
        <p>
          If you want your account and all its data permanently deleted, email us and we will do it
          within 30 days. Deletion is irreversible and we will say so before we act.
        </p>
      </Section>

      <Section heading="What you can ask us for">
        <p>
          A copy of your data, a correction to anything wrong, or deletion of the account. Export is
          built in — every report and the inventory list download as CSV from inside the product, any
          time, without asking us. For anything else, email us and we will respond within 30 days.
        </p>
      </Section>

      <Section heading="Cookies">
        <p>
          We set one thing in your browser: the session that keeps you signed in, plus a note of which
          company you last had selected. Both are necessary for the product to work and neither is
          used for advertising or tracking. Clearing your browser storage signs you out; nothing else
          breaks.
        </p>
      </Section>

      <Section heading="If something goes wrong">
        <p>
          If we become aware of a breach affecting your data, we will tell affected customers directly
          and promptly, describing what happened and what we are doing about it, rather than waiting
          to be asked.
        </p>
      </Section>

      <Section heading="Changes to this page">
        <p>
          If we change how we handle your data, we will update this page and change the date at the
          top. Material changes will be emailed to active customers.
        </p>
      </Section>
    </PolicyPage>
  );
}
