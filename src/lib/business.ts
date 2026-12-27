/**
 * The legal and contact details that appear across the policy pages.
 *
 * One place, because Razorpay checks that the name and contact details on the
 * website match the ones on the account, and three slightly different versions
 * across five pages is how that check fails.
 */
export const BUSINESS = {
  /** The individual the Razorpay account is registered to. */
  proprietor: "Himanshu Khudriya",
  /** The product name customers know. */
  product: "Loomvex",
  /** The trading name on the site and in the footer. */
  tradingAs: "JSK DataX Services",
  city: "Bhilwara",
  state: "Rajasthan",
  country: "India",
  phoneDisplay: "+91 73578 56133",
  phoneHref: "+917357856133",
  email: "jskdatascienceservices@gmail.com",
  /** Shown as the effective date on every policy page. */
  lastUpdated: "27 December 2026",
} as const;

/** How the business names itself in a policy: individual first, product second. */
export const LEGAL_NAME = `${BUSINESS.proprietor}, sole proprietor, trading as ${BUSINESS.tradingAs} and operating ${BUSINESS.product}`;

/** The policy pages Razorpay expects to find linked from the site. */
export const POLICY_LINKS: { href: string; label: string }[] = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/refund", label: "Refund & Cancellation" },
  { href: "/delivery", label: "Service Delivery" },
  { href: "/contact", label: "Contact Us" },
];
