import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * A Supabase client acting as the caller, built from their bearer token.
 * Row Level Security therefore still applies: this cannot read another
 * company's rows even if the request asks it to.
 */
export function createCallerClient(accessToken: string): SupabaseClient {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
}

/**
 * A client that bypasses Row Level Security. Only ever used on the server, and
 * only to write rows a customer must not be able to write for themselves —
 * chiefly `subscriptions`, where a self-served INSERT would be a free plan.
 *
 * Returns null when the key is absent so the caller can fail with a clear
 * message instead of silently falling back to the customer's own permissions.
 */
export function createServiceClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Caller = {
  userId: string;
  email: string | null;
  companyId: string;
  client: SupabaseClient;
};

export type CallerResult =
  | { ok: true; caller: Caller }
  | { ok: false; status: number; error: string };

function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (!token || scheme.toLowerCase() !== "bearer") return null;
  return token.trim() || null;
}

/**
 * Resolve the signed-in user and confirm they belong to `companyId`.
 * Without this, any caller could activate a paid plan on a company they
 * do not own, simply by posting that company's id.
 */
export async function requireCompanyMember(
  request: Request,
  companyId: unknown,
): Promise<CallerResult> {
  if (typeof companyId !== "string" || !companyId.trim()) {
    return { ok: false, status: 400, error: "A company must be selected." };
  }

  const token = bearerToken(request);
  if (!token) {
    return { ok: false, status: 401, error: "Sign in to continue." };
  }

  const client = createCallerClient(token);
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) {
    return { ok: false, status: 401, error: "Your session has expired. Sign in again." };
  }

  const { data: profile, error: profileError } = await client
    .from("profiles")
    .select("company_id")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profileError) {
    return { ok: false, status: 500, error: "Could not verify your account. Try again." };
  }
  if (!profile?.company_id || profile.company_id !== companyId) {
    return { ok: false, status: 403, error: "You do not have access to this company." };
  }

  return {
    ok: true,
    caller: { userId: data.user.id, email: data.user.email ?? null, companyId, client },
  };
}
