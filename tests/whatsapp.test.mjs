import test from "node:test";
import assert from "node:assert/strict";

import { buildShiftReport, normalizeIndianPhone, waLink } from "../src/lib/whatsapp.ts";

test("accepts the ways people actually type a number", () => {
  const forms = [
    "9876543210",
    "09876543210",
    "+919876543210",
    "919876543210",
    "+91 98765 43210",
    "91-9876-543210",
    "  9876543210  ",
    "0091 9876543210",
  ];
  for (const form of forms) {
    const result = normalizeIndianPhone(form);
    assert.equal(result.ok, true, `rejected ${form}`);
    assert.equal(result.e164, "919876543210", `wrong digits for ${form}`);
  }
});

test("rejects numbers that would send a mill's figures to a stranger", () => {
  // Too short, too long, and landline-style prefixes.
  for (const bad of ["98765", "98765432100", "1234567890", "5876543210", "0000000000"]) {
    assert.equal(normalizeIndianPhone(bad).ok, false, `accepted ${bad}`);
  }
});

test("rejects empty and junk input with a message a user can act on", () => {
  for (const bad of ["", "   ", "abcdefghij", null, undefined]) {
    const result = normalizeIndianPhone(bad);
    assert.equal(result.ok, false, `accepted ${String(bad)}`);
    assert.ok(result.error.length > 0);
  }
});

test("display format is readable back to the user", () => {
  const result = normalizeIndianPhone("9876543210");
  assert.equal(result.display, "+91 98765 43210");
});

test("a 12-digit number not starting with 91 is not silently truncated", () => {
  // 441234567890 is a UK number; chopping two digits would invent a wrong one.
  assert.equal(normalizeIndianPhone("441234567890").ok, false);
});

const base = {
  companyName: "Khudria Textile",
  date: "2026-03-11",
  shift: "morning",
  meters: 12450,
  defectPct: 1.8432,
  revenue: 186750,
};

test("the report leads with the numbers that matter", () => {
  const text = buildShiftReport(base);
  const lines = text.split("\n");
  assert.equal(lines[0], "*Khudria Textile*");
  assert.match(lines[1], /11 Mar 2026/);
  assert.match(lines[1], /Morning shift/);
  assert.match(text, /Production: 12,450 m/);
  assert.match(text, /Defects: 1\.84%/);
  assert.match(text, /Revenue: ₹1,86,750/);
  assert.match(text, /— Loomvex/);
});

test("revenue uses the Indian lakh grouping, not the western one", () => {
  const text = buildShiftReport({ ...base, revenue: 1860000 });
  assert.match(text, /₹18,60,000/);
  assert.doesNotMatch(text, /1,860,000/);
});

test("target is shown as a percentage only when there is one", () => {
  assert.match(buildShiftReport({ ...base, target: 15000 }), /Target: 15,000 m \(83%\)/);
  // A zero or missing target must not produce "Infinity%" or "NaN%".
  for (const target of [0, undefined, NaN]) {
    const text = buildShiftReport({ ...base, target });
    assert.doesNotMatch(text, /Target/);
    assert.doesNotMatch(text, /NaN|Infinity/);
  }
});

test("low stock appears only when something is low", () => {
  const withStock = buildShiftReport({
    ...base,
    lowStock: [{ name: "Cotton yarn", days: 2 }, { name: "Dye", days: 5 }],
  });
  assert.match(withStock, /Low stock: Cotton yarn \(2d\), Dye \(5d\)/);

  for (const empty of [[], undefined]) {
    assert.doesNotMatch(buildShiftReport({ ...base, lowStock: empty }), /Low stock/);
  }
});

test("no shift data says so rather than printing an empty label", () => {
  const text = buildShiftReport({ ...base, shift: "" });
  assert.match(text, /No shift data/);
  assert.doesNotMatch(text, /· $/m);
});

test("a bad date falls back to the raw value instead of Invalid Date", () => {
  const text = buildShiftReport({ ...base, date: "not-a-date" });
  assert.match(text, /not-a-date/);
  assert.doesNotMatch(text, /Invalid Date/);
});

test("the link opens a chat with one person already chosen", () => {
  const link = waLink("919876543210", "hello world");
  assert.match(link, /^https:\/\/wa\.me\/919876543210\?text=/);
  assert.match(link, /hello%20world/);
});

test("link encoding survives newlines, asterisks and the rupee sign", () => {
  const text = buildShiftReport(base);
  const link = waLink("919876543210", text);
  // A raw newline or # in a URL truncates the message in some clients.
  assert.doesNotMatch(link.split("?text=")[1], /[\n#]/);
  assert.equal(decodeURIComponent(link.split("?text=")[1]), text);
});

test("no number falls back to the contact picker rather than a broken link", () => {
  const link = waLink("", "hi");
  assert.equal(link.startsWith("https://wa.me/?text="), true);
});

test("a stored number is shown back readably, junk unchanged", async () => {
  const { displayPhone } = await import("../src/lib/whatsapp.ts");
  assert.equal(displayPhone("919876543210"), "+91 98765 43210");
  assert.equal(displayPhone("garbage"), "garbage");
  assert.equal(displayPhone(""), "");
});
