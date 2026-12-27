"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { readLinkError } from "@/lib/auth-link";

/** Long enough to be worth having; short enough that nobody writes it on the wall. */
const MIN_PASSWORD = 8;

type Phase = "checking" | "ready" | "no-link" | "done";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    // Read the URL before touching the client: with detectSessionInUrl on (the
    // default) supabase-js consumes the hash and clears it, so a later read
    // finds nothing.
    const hash = window.location.hash;
    const search = window.location.search;

    const run = async () => {
      if (!isSupabaseConfigured()) {
        if (!cancelled) {
          setError("Sign-in is not configured for this deployment. Contact support.");
          setPhase("no-link");
        }
        return;
      }

      const linkError = readLinkError(hash, search);
      if (linkError) {
        if (!cancelled) {
          setError(linkError);
          setPhase("no-link");
        }
        return;
      }

      const sb = getSupabase();

      // Projects configured for PKCE deliver a code instead of a token.
      const code = new URLSearchParams(search).get("code");
      if (code) {
        const { error: exchangeError } = await sb.auth.exchangeCodeForSession(code);
        if (exchangeError && !cancelled) {
          setError("That link could not be verified. Ask for a new one.");
          setPhase("no-link");
          return;
        }
      }

      // The recovery link signs the user in just long enough to change the
      // password. detectSessionInUrl resolves asynchronously, so wait for it
      // rather than deciding on the first miss.
      const { data } = await sb.auth.getSession();
      if (cancelled) return;
      if (data.session) {
        setPhase("ready");
        return;
      }

      const { data: listener } = sb.auth.onAuthStateChange((_event, session) => {
        if (!cancelled && session) setPhase("ready");
      });

      const timer = window.setTimeout(() => {
        if (!cancelled) {
          setPhase((current) => (current === "checking" ? "no-link" : current));
        }
      }, 3000);

      return () => {
        listener.subscription.unsubscribe();
        window.clearTimeout(timer);
      };
    };

    const cleanup = run();
    return () => {
      cancelled = true;
      void cleanup.then((fn) => fn?.());
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const sb = getSupabase();
      const { error: err } = await sb.auth.updateUser({ password });
      if (err) throw err;

      // Sign out straight after. The recovery link is a live session, and these
      // links get forwarded and left in inboxes; ending it here means the new
      // password is the only way back in.
      await sb.auth.signOut();
      setPhase("done");
      setTimeout(() => router.push("/login"), 2500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not update the password.";
      setError(message);
      setSaving(false);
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
            <div className="text-xs text-slate-500">Choose a new password</div>
          </div>
        </div>

        {phase === "checking" && <p className="text-sm text-slate-500">Checking your link…</p>}

        {phase === "no-link" && (
          <>
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-3">
              {error || "Open this page from the link in your reset email."}
            </div>
            <Link
              href="/forgot"
              className="mt-4 block w-full py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold text-center"
            >
              Send a new link
            </Link>
          </>
        )}

        {phase === "done" && (
          <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-3">
            Password updated. Taking you to the sign-in page…
          </div>
        )}

        {phase === "ready" && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-slate-500" htmlFor="password">
                New password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={MIN_PASSWORD}
                autoComplete="new-password"
                className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="text-xs text-slate-400 mt-1">At least {MIN_PASSWORD} characters.</p>
            </div>
            <div>
              <label className="text-xs text-slate-500" htmlFor="confirm">
                Repeat it
              </label>
              <input
                id="confirm"
                type="password"
                required
                autoComplete="new-password"
                className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>

            {error ? (
              <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>
            ) : null}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-[#E8820C] text-white rounded-lg text-sm font-semibold disabled:opacity-60"
            >
              {saving ? "Saving…" : "Set new password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
