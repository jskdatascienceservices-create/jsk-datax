// Browser regression: Setup saves entries without displaying the saved-record list.
// Start the preview with mock credentials (never use a live database for this test):
// NEXT_PUBLIC_SUPABASE_URL=https://setup-preview.invalid NEXT_PUBLIC_SUPABASE_ANON_KEY=preview-only-key npm run dev -- -p 3100
// PLAYWRIGHT_ENTRY=file:///path/to/playwright/index.mjs node tests/setup-entry-flow.mjs
// Every database/auth request is intercepted; unexpected external requests are blocked.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const { chromium } = await import(process.env.PLAYWRIGHT_ENTRY || "playwright");
const origin = "http://127.0.0.1:3100";
const databaseHost = "setup-preview.invalid";
const companyId = "11111111-1111-4111-8111-111111111111";
const user = {
  id: "22222222-2222-4222-8222-222222222222",
  email: "setup-test@example.invalid",
  aud: "authenticated",
  role: "authenticated",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  created_at: "2026-01-01T00:00:00Z",
};
const company = {
  id: companyId,
  name: "Test Mill",
  location: "Test location",
  price_per_metre: 15,
  working_days_per_month: 26,
};
const existingEntry = {
  id: "33333333-3333-4333-8333-333333333333",
  company_id: companyId,
  production_date: "2026-12-29",
  shift: "morning",
  loom_number: "L-01",
  target_production: 500,
  actual_production: 520,
  defect_meters: 5.2,
  price_per_metre: 15,
  revenue: 7800,
};
const browser = await chromium.launch();

async function preview({ width = 1280, plan = "pro", signedIn = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const state = {
    rows: [{ ...existingEntry }],
    inserts: [],
    reads: 0,
    failNextSave: false,
    unexpected: [],
  };
  const errors = [];
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin) return route.continue();
    if (url.hostname !== databaseHost) {
      state.unexpected.push(url.hostname);
      return route.abort();
    }
    const json = (value, status = 200) => route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(value),
    });
    if (url.pathname === "/auth/v1/user") return json(user);
    const table = url.pathname.split("/").pop();
    if (table === "profiles") return json({ id: user.id, company_id: companyId });
    if (table === "companies") return json([company]);
    if (table === "subscriptions") return json({
      id: "test-subscription",
      company_id: companyId,
      plan,
      status: "active",
      ends_at: new Date(Date.now() + 30 * 86400000).toISOString(),
    });
    if (table === "looms") return json([{
      id: "test-loom",
      company_id: companyId,
      loom_number: "L-01",
      target_per_shift: 500,
    }]);
    if (table === "production_entries") {
      if (request.method() === "POST") {
        const entry = request.postDataJSON();
        state.inserts.push(entry);
        if (state.failNextSave) {
          state.failNextSave = false;
          return json({ message: "Test save failed. Please retry." }, 400);
        }
        state.rows.push({ id: `saved-${state.inserts.length}`, ...entry });
        return route.fulfill({ status: 201, body: "" });
      }
      state.reads++;
      return json(state.rows);
    }
    if (["production", "inventory", "login_activities"].includes(table)) return json([]);
    state.unexpected.push(url.pathname);
    return route.abort();
  });
  if (signedIn) {
    await context.addInitScript(({ user, companyId }) => {
      localStorage.setItem("jsk_active_company", companyId);
      localStorage.setItem("sb-setup-preview-auth-token", JSON.stringify({
        access_token: "test-only-access-token",
        refresh_token: "test-only-refresh-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user,
      }));
    }, { user, companyId });
  }
  const page = await context.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  return { context, page, state, errors };
}

function productionForm(page) {
  return page.getByRole("heading", {
    name: "Production Entry (Target / Actual / Defect / Revenue)", exact: true,
  }).locator("..");
}

async function fillEntry(form) {
  await form.locator('input[type="date"]').fill("2026-12-30");
  await form.locator("select").nth(0).selectOption("afternoon");
  await form.locator("select").nth(1).selectOption("L-01");
  await form.getByPlaceholder("e.g. 500", { exact: true }).fill("500");
  await form.getByPlaceholder("e.g. 520", { exact: true }).fill("480");
  await form.getByPlaceholder("e.g. 5.2", { exact: true }).fill("6");
  await form.getByPlaceholder("e.g. 15.50", { exact: true }).fill("15");
}

try {
  await mkdir(".next/setup-entry-checks", { recursive: true });
  for (const width of [390, 1280]) {
    const { context, page, state, errors } = await preview({ width });
    await page.goto(`${origin}/setup`);
    const form = productionForm(page);
    await form.waitFor();
    assert.equal(await form.locator("ul, table").count(), 0);
    assert.equal(await form.getByRole("button", { name: "Delete", exact: true }).count(), 0);
    assert.equal(state.reads, 0, "Setup must not fetch saved entries");

    await form.getByRole("button", { name: "Save Production Entry", exact: true }).click();
    await form.getByRole("alert").waitFor();
    assert.match(await form.getByRole("alert").innerText(), /Select loom/);
    assert.equal(state.inserts.length, 0, "An incomplete form must not be saved");

    await fillEntry(form);
    await form.getByRole("button", { name: "Save Production Entry", exact: true }).click();
    await form.getByRole("status").waitFor();
    assert.equal(await form.getByRole("status").innerText(), "Production entry saved.");
    assert.equal(state.inserts.length, 1);
    assert.deepEqual(state.inserts[0], {
      company_id: companyId,
      production_date: "2026-12-30",
      shift: "afternoon",
      loom_number: "L-01",
      target_production: 500,
      actual_production: 480,
      defect_meters: 6,
      price_per_metre: 15,
      revenue: 7200,
    });
    assert.equal(await form.getByPlaceholder("e.g. 520", { exact: true }).inputValue(), "");
    assert.equal(await form.locator("ul, table").count(), 0);
    assert.equal(state.reads, 0, "Saving must not refetch the removed list");
    await form.screenshot({ path: `.next/setup-entry-checks/setup-${width}.png` });

    await form.getByRole("link", { name: "View History", exact: true }).click();
    await page.waitForURL(`${origin}/history`);
    await page.getByRole("button", { name: /30 Dec,? 2026/ }).click();
    assert.match(await page.locator("tbody").innerText(), /L-01\s+afternoon\s+480\s+6/i);
    await page.getByRole("button", { name: /29 Dec,? 2026/ }).waitFor();
    assert.equal(state.rows.length, 2, "Existing and newly saved records remain intact");
    assert.deepEqual(state.unexpected, []);
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}px: clean Setup form, save confirmation, reset and History navigation`);
    await context.close();
  }

  const failed = await preview();
  await failed.page.goto(`${origin}/setup`);
  const form = productionForm(failed.page);
  await form.waitFor();
  await fillEntry(form);
  failed.state.failNextSave = true;
  await form.getByRole("button", { name: "Save Production Entry", exact: true }).click();
  await form.getByRole("alert").waitFor();
  assert.match(await form.getByRole("alert").innerText(), /Test save failed/);
  assert.equal(await form.getByPlaceholder("e.g. 520", { exact: true }).inputValue(), "480");
  assert.equal(await form.getByRole("button", { name: "Save Production Entry", exact: true }).isEnabled(), true);
  assert.equal(failed.state.rows.length, 1);
  assert.deepEqual(failed.state.unexpected, []);
  assert.deepEqual(failed.errors, []);
  console.log("PASS failed save: inline error, values retained, retry enabled");
  await failed.context.close();

  const basic = await preview({ plan: "basic" });
  await basic.page.goto(`${origin}/setup`);
  await productionForm(basic.page).waitFor();
  await productionForm(basic.page).getByRole("link", { name: "View History", exact: true }).click();
  await basic.page.getByText("Included in the Pro plan.", { exact: true }).waitFor();
  assert.deepEqual(basic.state.unexpected, []);
  assert.deepEqual(basic.errors, []);
  console.log("PASS Basic plan: Setup remains available, existing Pro History restriction is unchanged");
  await basic.context.close();

  const signedOut = await preview({ signedIn: false });
  await signedOut.page.goto(`${origin}/setup`);
  await signedOut.page.waitForURL(`${origin}/login`);
  assert.deepEqual(signedOut.state.unexpected, []);
  assert.deepEqual(signedOut.errors, []);
  console.log("PASS signed out: Setup still redirects to login");
  await signedOut.context.close();
} finally {
  await browser.close();
}
