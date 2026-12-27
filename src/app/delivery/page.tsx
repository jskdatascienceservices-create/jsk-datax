import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, Section } from "@/components/policy-page";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "Service Delivery Policy · Loomvex",
  description: "How and when Loomvex is delivered after payment. Nothing is shipped.",
};

export default function DeliveryPolicyPage() {
  return (
    <PolicyPage
      title="Service Delivery Policy"
      intro="Loomvex is software you use in a web browser. Nothing is shipped, and there is nothing to wait for."
    >
      <Section heading="Nothing is physically shipped">
        <p>
          {BUSINESS.product} is delivered entirely online. There is no hardware, no installation
          media and no courier. No shipping charge is collected because nothing is shipped, and no
          delivery address is required.
        </p>
      </Section>

      <Section heading="When you get access">
        <p>
          <b>Immediately.</b> The moment Razorpay confirms your payment, your plan is activated and
          the features it includes unlock. In practice this is a few seconds. You do not need to wait
          for us to do anything by hand.
        </p>
        <p>
          If a payment succeeds but the plan does not activate, the screen shows a payment reference.
          Send it to us and we will fix it the same working day — or refund you, under the{" "}
          <Link href="/refund" className="text-[#E8820C] font-semibold hover:underline">
            refund policy
          </Link>
          .
        </p>
      </Section>

      <Section heading="How long access lasts">
        <p>
          Each payment covers <b>30 days</b> from the day it clears. Nothing renews automatically. You
          are warned inside the product one day before the period ends, and there is a seven-day grace
          period afterwards during which everything keeps working.
        </p>
      </Section>

      <Section heading="What you need to use it">
        <p>
          A device with a web browser and an internet connection. It works on a phone, a tablet and a
          desktop. There is nothing to install and no minimum hardware beyond that.
        </p>
      </Section>

      <Section heading="Getting set up">
        <p>
          Create an account, add your looms and shifts in Setup, and start entering production — or
          upload an existing CSV and the dashboard fills itself in. For our early customers we do this
          on a call together rather than leaving you with an empty dashboard.
        </p>
      </Section>

      <Section heading="Service territory">
        <p>
          {BUSINESS.product} is sold in {BUSINESS.country} and priced in Indian Rupees. It is
          accessible from anywhere with an internet connection.
        </p>
      </Section>

      <Section heading="If something does not arrive">
        <p>
          If you have paid and cannot get in, email{" "}
          <a href={`mailto:${BUSINESS.email}`} className="text-[#E8820C] font-semibold hover:underline">
            {BUSINESS.email}
          </a>{" "}
          or call {BUSINESS.phoneDisplay}. Access problems after a successful payment are treated as
          urgent.
        </p>
      </Section>
    </PolicyPage>
  );
}
