/**
 * Reading what a Supabase auth redirect is telling us.
 *
 * A dead reset link does not throw. Supabase redirects to the page with the
 * failure in the URL — sometimes in the hash, sometimes in the query, depending
 * on the project's flow — and the page is expected to notice. Missing it leaves
 * the customer on a form that silently cannot work.
 */

/** The message to show, or null when the URL carries no failure. */
export function readLinkError(hash: string, search: string): string | null {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const query = new URLSearchParams(search);
  const code = params.get("error_code") || query.get("error_code");
  const description = params.get("error_description") || query.get("error_description");

  if (!code && !description) return null;

  // By far the common case: a mill owner opens the email the next morning.
  if (code === "otp_expired" || code === "403") {
    return "That link has expired. Reset links are good for one hour and can only be used once.";
  }

  // Supabase sends these form-encoded, so plus signs stand in for spaces.
  return description ? description.replace(/\+/g, " ") : "That link is no longer valid.";
}
