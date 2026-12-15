import { NextRequest, NextResponse } from "next/server";
import { requireCompanyMember } from "@/lib/server/auth";
import { readAdvanceEligibility } from "@/lib/server/entitlement";

// Reads the caller's token and query string, so it can never be prerendered.
export const dynamic = "force-dynamic";

/** Lets the pricing page show why Advance is locked, using the same server check. */
export async function GET(req: NextRequest) {
  try {
    const companyId = req.nextUrl.searchParams.get("companyId");
    const auth = await requireCompanyMember(req, companyId);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const advance = await readAdvanceEligibility(auth.caller.client, auth.caller.companyId);
    return NextResponse.json({ advance });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Could not read plan status";
    console.error("plan-status failed:", message);
    return NextResponse.json({ error: "Could not check your plan status." }, { status: 500 });
  }
}
