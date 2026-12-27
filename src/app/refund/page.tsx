import type { Metadata } from "next";
import { PolicyPage, Section } from "@/components/policy-page";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy · Loomvex",
  description: "When Loomvex refunds a payment, and how cancellation works.",
};

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      title="Refund & Cancellation Policy"
      intro="Short version: there is nothing recurring to cancel, and we refund anything charged in error. The detail is below."
    >
      <Section heading="There is no subscription to cancel">
        <p>
          {BUSINESS.product} does not auto-renew. Each payment buys 30 days and then stops. There is
          no standing mandate on your card and no recurring charge, so there is no cancellation to
          perform — if you do not want to continue, simply do not buy another period. Nothing further
          will be taken.
        </p>
        <p>
          Your data is not deleted when a period ends. The dashboard locks after a seven-day grace
          period, and everything is restored if you come back.
        </p>
      </Section>

      <Section heading="When we refund in full">
        <p>We refund the whole amount, no questions, in these cases:</p>
        <p>
          <b>A duplicate charge.</b> If you were charged twice for the same period, the second charge
          comes back.
        </p>
        <p>
          <b>A charge you did not make.</b> If a payment was taken without your authorisation, tell us
          and we will refund it and help you secure the account.
        </p>
        <p>
          <b>We could not activate your plan.</b> If a payment succeeded but the plan did not switch
          on and we cannot fix it promptly, you get the money back.
        </p>
        <p>
          <b>We discontinue the service.</b> If we stop operating {BUSINESS.product} during a period
          you have paid for, we refund the unused part.
        </p>
        <p>
          <b>You ask within 48 hours and have barely used it.</b> If you paid, looked at it, decided
          it is not for you and tell us within two days, we will refund you.
        </p>
      </Section>

      <Section heading="When we do not refund">
        <p>
          <b>A period you have used.</b> Access is granted the moment payment clears and the full
          30 days are available to you immediately. Once you are past the first 48 hours and have been
          using the product, that period is not refundable — including if you stop using it partway
          through, or if you switch plans and the previous plan&apos;s remaining days end.
        </p>
        <p>
          <b>Dissatisfaction with results.</b> {BUSINESS.product} reports what your team enters. We
          cannot refund because the numbers were disappointing, or because the data entered was
          incomplete.
        </p>
        <p>
          <b>Outages outside our control.</b> Short interruptions from our hosting, database or
          payment providers do not trigger a refund. A long outage is a different matter — see below.
        </p>
      </Section>

      <Section heading="If the service is down for a long time">
        <p>
          If {BUSINESS.product} is unavailable for more than 48 consecutive hours through a fault on
          our side, email us and we will extend your period by the time lost, or refund it
          pro-rata — your choice.
        </p>
      </Section>

      <Section heading="How to ask for a refund">
        <p>
          Email{" "}
          <a href={`mailto:${BUSINESS.email}`} className="text-[#E8820C] font-semibold hover:underline">
            {BUSINESS.email}
          </a>{" "}
          or call {BUSINESS.phoneDisplay}. Include the email address on the account and the Razorpay
          payment reference if you have it — it appears on your payment receipt and on the screen
          after checkout.
        </p>
      </Section>

      <Section heading="How long it takes">
        <p>
          We respond within <b>2 working days</b> and approve or explain our decision then. An
          approved refund is submitted to Razorpay within <b>3 working days</b> and goes back to the
          same card, UPI ID or account you paid from. Your bank then typically takes a further{" "}
          <b>5 to 7 working days</b> to show it. We cannot refund to a different account than the one
          that paid.
        </p>
      </Section>

      <Section heading="If you disagree with our decision">
        <p>
          Tell us why. We are a small business and we would rather resolve a complaint directly than
          have it escalated. If we still cannot agree, you keep every right available to you under
          Indian consumer law — nothing on this page takes those away.
        </p>
      </Section>
    </PolicyPage>
  );
}
