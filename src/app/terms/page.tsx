import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, Section } from "@/components/policy-page";
import { BUSINESS, LEGAL_NAME } from "@/lib/business";

export const metadata: Metadata = {
  title: "Terms & Conditions · Loomvex",
  description: "The agreement between your mill and Loomvex.",
};

export default function TermsPage() {
  return (
    <PolicyPage
      title="Terms & Conditions"
      intro="These are the terms on which you use Loomvex. They are written to be read, not to be skipped. By creating an account you agree to them."
    >
      <Section heading="Who you are contracting with">
        <p>
          {LEGAL_NAME}, based in {BUSINESS.city}, {BUSINESS.state}, {BUSINESS.country}. In these
          terms &ldquo;we&rdquo; and &ldquo;us&rdquo; mean that business, and &ldquo;you&rdquo; means
          the mill or company holding the account.
        </p>
      </Section>

      <Section heading="What the service is">
        <p>
          A web application for recording and analysing textile production: shift entry, a live
          dashboard, CSV import and export, quality defect logging, shift handover notes, inventory
          stock-days, historical reports and a production forecast. Which of these you get depends on
          your plan — see the{" "}
          <Link href="/pricing" className="text-[#E8820C] font-semibold hover:underline">
            plans page
          </Link>
          .
        </p>
        <p>
          We sell what is built and working today. We do not promise features that do not yet exist,
          and nothing on our marketing pages should be read as a commitment to build something.
        </p>
      </Section>

      <Section heading="Your account">
        <p>
          You are responsible for keeping your password private and for everything done under your
          account. Tell us immediately if you think someone else has access. Do not share one login
          across people who should not see each other&apos;s data — additional users should have their
          own accounts.
        </p>
        <p>
          You must be at least 18 and authorised to enter into this agreement for your business.
        </p>
      </Section>

      <Section heading="Paying for it">
        <p>
          Plans are {BUSINESS.product} Basic at ₹2,999 per month and Pro at ₹7,999 per month. The
          price shown is the price charged; there is nothing added at checkout.
        </p>
        <p>
          <b>Each payment buys 30 days</b>, starting the day it clears. There is no automatic renewal
          and no standing mandate on your card — we cannot charge you again without you choosing to
          pay. When the 30 days run out, you decide whether to buy another period.
        </p>
        <p>
          You may switch between plans at any time. A switch starts a new 30-day period on the day it
          is paid, and any days remaining on the previous plan end at that point.
        </p>
        <p>
          Prices may change, but never for a period you have already paid for. We will give at least
          30 days&apos; notice of a change.
        </p>
      </Section>

      <Section heading="When a plan runs out">
        <p>
          You get a warning in the product one day before expiry. After expiry there is a grace period
          of seven days during which the product keeps working, so that a missed renewal never costs
          you a shift&apos;s data entry. After that the product locks.
        </p>
        <p>
          <b>Locking is not deleting.</b> Your production history, looms, inventory, defects and
          handovers are kept, and renewing restores access to all of it.
        </p>
      </Section>

      <Section heading="Your data is yours">
        <p>
          You own everything you put into {BUSINESS.product}. We claim no rights over your production
          data and will not sell it, share it with other mills, or use it to build a product for
          someone else. We process it only to run the service for you.
        </p>
        <p>
          You can export it as CSV from inside the product at any time, including during the grace
          period. We would rather you leave with your data than feel trapped by it.
        </p>
      </Section>

      <Section heading="What we ask of you">
        <p>
          Do not attempt to access another company&apos;s data, break or circumvent the plan limits,
          resell access to the product, or use it for anything unlawful. Do not upload material you
          have no right to upload. We may suspend an account that does these things, and will tell
          you why.
        </p>
      </Section>

      <Section heading="What we can and cannot promise">
        <p>
          We work to keep {BUSINESS.product} available and correct, but it is provided as it is. We do
          not guarantee uninterrupted service — we depend on hosting, database and payment providers
          we do not control, and we are a small business, not a 24-hour operations centre.
        </p>
        <p>
          <b>The numbers are only as good as what is entered.</b> Dashboards, reports and the forecast
          are calculated from the data your team puts in. They are decision support, not a substitute
          for your own judgement, and we are not liable for business decisions made from them.
        </p>
        <p>
          Keep your own copies of anything critical. CSV export exists for exactly this.
        </p>
      </Section>

      <Section heading="Liability">
        <p>
          Where liability cannot lawfully be excluded, our total liability to you for any claim is
          limited to the amount you paid us in the three months before the claim arose. We are not
          liable for lost profits, lost production, or indirect or consequential loss.
        </p>
        <p>Nothing here limits liability for fraud, or for anything that cannot be limited by law.</p>
      </Section>

      <Section heading="Ending the agreement">
        <p>
          You can stop at any time by simply not buying another period — there is nothing to cancel,
          because nothing recurs. You may ask us to delete your account and data permanently, and we
          will.
        </p>
        <p>
          We may end the agreement if you breach these terms, or with 30 days&apos; notice if we
          discontinue the service. If we discontinue it, we will refund any unused part of a period
          you have paid for and give you time to export your data.
        </p>
      </Section>

      <Section heading="Law and jurisdiction">
        <p>
          These terms are governed by the laws of India. The courts at {BUSINESS.city},{" "}
          {BUSINESS.state} have jurisdiction. If there is a dispute, contact us first — we would
          rather fix it than argue about it.
        </p>
      </Section>
    </PolicyPage>
  );
}
