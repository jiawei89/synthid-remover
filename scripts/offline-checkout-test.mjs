// Offline checkout harness — the pricing contract fixture, a mock provider,
// no network. Asserts the exact plan → price mapping the Worker charges with,
// and that unknown plans, wrong billing periods and missing prices are
// rejected before any provider call could charge.
//
//   node scripts/offline-checkout-test.mjs mapping
//   node scripts/offline-checkout-test.mjs unknown-plan
//   node scripts/offline-checkout-test.mjs wrong-interval
//   node scripts/offline-checkout-test.mjs missing-price
//
// One scenario per process: the Worker caches a matched price in-module, so
// the rejection scenarios need an untouched cache to prove the lookup itself
// rejects.

import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import assert from "node:assert/strict";

const scenario = process.argv[2] ?? "mapping";
const fixture = JSON.parse(fs.readFileSync(".shipsite/plan/offline-checkout.json", "utf8"));
assert.equal(fixture.offlineOnly, true, "offline-checkout.json must be offlineOnly");
assert.ok(Array.isArray(fixture.plans) && fixture.plans.length > 0, "fixture has plans (empty would allow rejection tests only)");

const PROJECT = "proj_offline_harness";
const env = {
  SHIPSITE_ENVIRONMENT: "preview",
  PAYMENT_TEST_SECRET_KEY: "sk_test_offline_fixture",
  SHIPSITE_PROJECT_ID: PROJECT,
};

/* ---------- a D1-shaped database over node:sqlite, migrations applied ---------- */

const sqlite = new DatabaseSync(":memory:");
sqlite.exec(fs.readFileSync("migrations/001_create_sessions_orders_plans_waitlist.sql", "utf8"));
const db = {  prepare(sql) {
    return {
      bind(...args) {
        const stmt = sqlite.prepare(sql);
        return {
          run: () => stmt.run(...args),
          all: () => stmt.all(...args),
          first: () => stmt.get(...args) ?? null,
        };
      },
    };
  },
};
env.DB = db;

const calls = [];
const checkoutSessions = [];
const realFetch = globalThis.fetch;
const fixturePrice = (plan, overrides = {}) => ({
  id: `price_fixture_${plan.planId}`,
  object: "price",
  active: true,
  currency: "usd",
  unit_amount: plan.amountUsd * 100,
  recurring: plan.interval === "none" ? null : { interval: plan.interval, interval_count: 1 },
  created: 1_700_000_000,
  metadata: { shipsite_project_id: PROJECT, shipsite_tier_id: plan.planId },
  ...overrides,
});
// The Worker pins its own coupon id; the harness asserts the contract it must carry, not a harness-invented id.
const couponId = "synthid-remover-first-month";
const couponCreations = [];

globalThis.fetch = async (url, init) => {
  const target = new URL(String(url));
  assert.ok(url.startsWith("https://api.stripe.com/"), "provider calls go to the Stripe API only");
  calls.push({ method: init?.method ?? "GET", path: `${target.pathname}${target.search}`, body: init?.body ? String(init.body) : null });
  const key = `${init?.method ?? "GET"} ${target.pathname}`;

  if (key === "GET /v1/prices/search") {
    const query = target.searchParams.get("query") ?? "";
    assert.ok(query.includes(`metadata['shipsite_project_id']:'${PROJECT}'`), "price lookup filters on this project's metadata");
    const tier = /metadata\['shipsite_tier_id'\]:'([^']+)'/.exec(query)?.[1] ?? "";
    if (scenario === "missing-price" && tier === "pro-monthly") return Response.json({ data: [] });
    const plan = fixture.plans.find((p) => p.planId === tier);
    if (!plan) return Response.json({ data: [] });
    // wrong-interval: the provider holds a monthly price where the annual tier asks for year.
    const price = scenario === "wrong-interval" && plan.planId === "pro-annual" ? fixturePrice(plan, { recurring: { interval: "month", interval_count: 1 } }) : fixturePrice(plan);
    return Response.json({ data: [price] });
  }
  if (key === "POST /v1/customers") return Response.json({ id: "cus_offline_fixture" });
  if (key === "GET /v1/invoices") return Response.json({ data: [] });
  if (key === "POST /v1/coupons") {
    couponCreations.push(Object.fromEntries(new URLSearchParams(init.body ?? "")));
    return Response.json({ id: couponId });
  }
  if (key === "GET /v1/coupons/synthid-remover-first-month") return Response.json({ id: couponId });
  if (key === "POST /v1/checkout/sessions") {
    checkoutSessions.push(Object.fromEntries(new URLSearchParams(init.body ?? "")));
    return Response.json({ id: `cs_offline_${checkoutSessions.length}`, url: "https://checkout.stripe.com/pay/cs_offline_mock" });
  }
  throw new Error(`offline harness: unexpected provider call ${key}`);
};

/* ---------- run the Worker route offline ---------- */

const mod = await import("../backend/api.mjs");
const handler = mod.handleApiRequest ?? mod.default;
assert.equal(typeof handler, "function", "backend/api.mjs exports the API handler");

async function checkout(planId) {
  const apiUrl = new URL(`https://preview.example/api/pay/checkout?plan=${encodeURIComponent(planId)}`);
  const request = new Request(apiUrl, { headers: { "x-shipsite-qa-visit": "offline-harness", accept: "application/json" } });
  return handler(request, env, { waitUntil() {}, passThroughOnException() {} }, apiUrl);
}
const orderRow = (orderId) =>
  sqlite.prepare("SELECT * FROM shipsite_orders WHERE id = ?").get(orderId) ?? null;

if (scenario === "mapping") {
  for (const plan of fixture.plans) {
    calls.length = 0;
    checkoutSessions.length = 0;
    const res = await checkout(plan.planId);
    assert.equal(res.status, 303, `${plan.planId}: checkout redirects to the hosted page`);
    const location = res.headers.get("Location");
    assert.match(location ?? "", /^https:\/\/checkout\.stripe\.com\//, `${plan.planId}: redirect goes to the provider's hosted page`);

    assert.equal(calls.filter((c) => c.path.startsWith("/v1/prices/search")).length, 1, `${plan.planId}: exactly one price lookup`);
    const made = checkoutSessions.at(-1);
    assert.ok(made, `${plan.planId}: a checkout session is created`);
    const wantMode = plan.interval === "none" ? "payment" : "subscription";
    assert.equal(made.mode, wantMode, `${plan.planId}: charges as ${wantMode}`);
    assert.equal(made["line_items[0][price]"], `price_fixture_${plan.planId}`, `${plan.planId}: charges the tier's own price`);
    assert.equal(made["line_items[0][quantity]"], "1");
    assert.equal(made["metadata[shipsite_project_id]"], PROJECT, `${plan.planId}: session tagged with the project`);
    assert.equal(made["metadata[shipsite_tier_id]"], plan.planId, `${plan.planId}: session tagged with the tier`);
    assert.match(made["metadata[order_id]"] ?? "", /^ord_/, `${plan.planId}: a unique order id is persisted before redirect`);
    assert.match(made.client_reference_id ?? "", /^v:/, `${plan.planId}: a guest checkout binds to a stable visitor key, no sign-in`);
    if (wantMode === "subscription") {
      assert.equal(made["subscription_data[metadata][shipsite_tier_id]"], plan.planId, `${plan.planId}: subscription metadata carries the tier`);
    } else {
      assert.equal(made["payment_intent_data[metadata][shipsite_tier_id]"], plan.planId, `${plan.planId}: payment intent metadata carries the tier`);
    }
    // The persisted order matches the exact amounts of the approved pricing contract.
    const order = orderRow(made["metadata[order_id]"]);
    assert.equal(order?.tier, plan.planId, `${plan.planId}: the pending order is bound before redirect`);
    assert.equal(order?.status, "pending", `${plan.planId}: the order starts pending — granted only from the verified provider session`);
    assert.equal(order?.amount_usd, plan.amountUsd, `${plan.planId}: order amount is the contract amount`);
    assert.equal(order?.billing_period, plan.interval === "none" ? "once" : plan.interval === "month" ? "monthly" : "annual");
    // Intro offer: one first-period coupon on pro-monthly, first-time only.
    if (plan.planId === "pro-monthly") {
      assert.equal(made["discounts[0][coupon]"], couponId, "pro-monthly carries the first-month intro coupon");
      // The intro offer is one first-period coupon: $6 off once, tagged to this project and tier.
      assert.ok(couponCreations.length >= 1, "the intro coupon is created (or already exists) before it is applied");
      const couponBody = couponCreations.at(-1);
      assert.equal(couponBody?.id, couponId, "intro coupon pinned to the Worker's own id");
      assert.equal(couponBody?.amount_off, "600", "intro coupon takes $6 off the first period");
      assert.equal(couponBody?.duration, "once", "intro coupon applies to one period only");
      assert.equal(couponBody?.["metadata[shipsite_project_id]"], PROJECT, "intro coupon tagged with the project");
      assert.equal(couponBody?.["metadata[shipsite_tier_id]"], "pro-monthly", "intro coupon tagged with the tier");
      // First-time only: the coupon is applied only when the provider reports no paid invoice for the customer.
      const invoiceLookups = calls.filter((c) => c.path.startsWith("/v1/invoices"));
      assert.ok(invoiceLookups.length >= 1, "the Worker checks paid history before applying the intro offer");
    } else {
      assert.ok(!("discounts[0][coupon]" in made), `${plan.planId}: no intro coupon`);
    }
  }
  console.log(`mapping OK: ${fixture.plans.length} plans mapped exactly to the approved pricing contract, no network`);
} else if (scenario === "unknown-plan") {
  const res = await checkout("enterprise");
  assert.equal(res.status, 400, "an unknown plan is rejected");
  const body = await res.json();
  assert.equal(body.error, "bad_request");
  assert.equal(calls.length, 0, "an unknown plan never reaches the provider");
  console.log("unknown-plan OK: rejected 400 bad_request with zero provider calls");
} else if (scenario === "wrong-interval") {
  const res = await checkout("pro-annual");
  assert.equal(res.status, 503, "a price whose billing period does not match the tier is rejected");
  const body = await res.json();
  assert.equal(body.error, "price_not_configured");
  assert.equal(checkoutSessions.length, 0, "no checkout session is created for a mismatched period");
  assert.equal(calls.filter((c) => c.path.startsWith("/v1/checkout/sessions")).length, 0, "the provider is never asked to charge the wrong price");
  console.log("wrong-interval OK: monthly price offered for the annual tier rejected 503 price_not_configured");
} else if (scenario === "missing-price") {
  const res = await checkout("pro-monthly");
  assert.equal(res.status, 503, "a missing price is rejected");
  const body = await res.json();
  assert.equal(body.error, "price_not_configured");
  assert.equal(checkoutSessions.length, 0, "no checkout session is created without a price");
  console.log("missing-price OK: missing price rejected 503 price_not_configured");
} else {
  throw new Error(`unknown scenario ${scenario}`);
}

globalThis.fetch = realFetch;
