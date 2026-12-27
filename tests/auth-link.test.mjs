import test from "node:test";
import assert from "node:assert/strict";
import { readLinkError } from "../src/lib/auth-link.ts";

test("a clean redirect carries no error", () => {
  assert.equal(readLinkError("", ""), null);
  assert.equal(readLinkError("#access_token=abc&type=recovery", ""), null);
});

test("an expired link says so in words a mill owner can act on", () => {
  const msg = readLinkError("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired", "");
  assert.match(msg, /expired/i);
  assert.match(msg, /one hour/i);
});

test("the error is found in the query string too, not only the hash", () => {
  const msg = readLinkError("", "?error_code=otp_expired");
  assert.match(msg, /expired/i);
});

test("an unfamiliar failure still reaches the customer rather than being swallowed", () => {
  const msg = readLinkError("#error_description=Something+odd+happened", "");
  assert.equal(msg, "Something odd happened");
});

test("plus signs become spaces, since Supabase form-encodes the description", () => {
  assert.equal(readLinkError("#error_description=a+b+c", ""), "a b c");
});

test("an error code with no description still produces a message", () => {
  assert.equal(readLinkError("#error_code=unexpected_failure", ""), "That link is no longer valid.");
});

test("a 403 is treated as the expired link it usually is", () => {
  assert.match(readLinkError("#error_code=403", ""), /expired/i);
});
