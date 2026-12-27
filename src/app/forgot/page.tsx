"use client";

import { useState } from "react";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Sign-in is not configured for this deployment. Contact support.");
      return;
    }

    setLoading(true);
    try {
      const { error: err } = await getSupabase().auth.resetPasswordForEmail(email.trim(), {
        // Must also be listed under Authentication → URL Configuration →
        // Redirect URLs in Supabase, or the link lands on the site root with
        // the token still attached and nothing to consume it.
        redirectTo: `${window.location.origin}/reset`,
      });
      if (err) throw err;
      setSent(true);
    } catch (err: unknown) {
      // Rate limiting is the one failure worth naming: the customer should wait
      // rather than click send five more times.
      const message = err instanceof Error ? err.message : "Could not send the reset link.";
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
            <div className="text-xs text-slate-500">Reset your password</div>
          </div>
        </div>

        {sent ? (
          <>
            {/* Deliberately the same message whether or not the address has an
                account. Saying "no account with that email" would let anyone
                test whether a mill is a customer of ours. */}
            <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-3">
              If an account exists for <b>{email.trim()}</b>, a reset link is on its way. It is
              valid for one hour and can be used once.
            </div>
            <p className="text-xs text-slate-500 mt-4">
              Nothing in a few minutes? Check spam, and make sure you typed the address you signed
              up with.
            </p>
            <button
              onClick={() => setSent(false)}
              className="mt-4 w-full py-2.5 bg-slate-100 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-200"
            >
              Use a different address
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-slate-600">
              Enter the email you signed up with and we will send you a link to set a new password.
            </p>
            <div>
              <label className="text-xs text-slate-500" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {error ? (
              <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold disabled:opacity-60"
            >
              {loading ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}

        <p className="text-xs text-slate-500 mt-4 text-center">
          Remembered it?{" "}
          <Link href="/login" className="text-[#E8820C] font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
