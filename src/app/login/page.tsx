"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { getProfile, getActiveSubscription } from "@/lib/supabase/subscription";
import { isFounder } from "@/lib/supabase/admin";

async function recordLoginActivity(companyId: string, userId: string, userEmail: string) {
  try {
    // Get client IP (approximation via headers in serverless)
    // In Vercel, we can't easily get real IP, but we'll store what we can
    await getSupabase().from("login_activities").insert({
      company_id: companyId,
      user_id: userId,
      user_email: userEmail,
      // IP and user agent would need server-side capture
    });
  } catch (e) {
    console.error("Failed to record login activity:", e);
    // Don't block login if activity recording fails
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Supabase not configured");
      return;
    }

    setLoading(true);
    try {
      const { error: err } = await getSupabase().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (err) throw err;

      const profile = await getProfile();
      const userEmail = profile?.email || email.trim();
      const userId = profile?.id;

      // Record login activity if company linked
      if (profile?.company_id && userId) {
        await recordLoginActivity(profile.company_id, userId, userEmail);
      }

      if (profile?.company_id) {
        localStorage.setItem("jsk_active_company", profile.company_id);
      }

      // Founder → dashboard, no payment
      if (isFounder(userEmail)) {
        router.push("/dashboard");
        return;
      }

      // Other companies → need active plan
      if (profile?.company_id) {
        const sub = await getActiveSubscription(profile.company_id);
        router.push(sub ? "/dashboard" : "/pricing");
      } else {
        router.push("/pricing");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <div className="w-9 h-9 bg-[#E8820C] rounded-lg flex items-center justify-center text-white font-extrabold">
            L
          </div>
          <div>
            <div className="font-bold text-[#0F1624]">Loomvex</div>
            <div className="text-xs text-slate-500">Company login</div>
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs text-slate-500">Email</label>
            <input
              type="email"
              required
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label className="text-xs text-slate-500">Password</label>
              <Link href="/forgot" className="text-xs text-[#E8820C] font-semibold hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error ? (
            <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="text-xs text-slate-500 mt-4 text-center">
          New company?{" "}
          <Link href="/signup" className="text-[#E8820C] font-semibold">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}