// The site's Worker backend: Google sign-in, Stripe checkout / return / plan /
// portal / webhook / status, the contact inbox and the launch waitlist, and the
// browser event kit's intake. worker.mjs dispatches /api/* here (and the
// IndexNow key file) and keeps the transport rules around every answer.
// Secrets: PAYMENT_TEST_SECRET_KEY is the preview's key, PAYMENT_SECRET_KEY the
// production one — chosen by SHIPSITE_ENVIRONMENT, never by which key is found.

const PAID_TIERS = ["pro", "pro-annual", "pack-20"];
const SUBSCRIPTION_TIERS = new Set(["pro", "pro-annual"]);
const PERIOD_OF = { pro: "monthly", "pro-annual": "annual", "pack-20": "once" };
const FREE_LIMITS = { max_files: 1, max_mb: 50, max_mp: 40 };
const TIER_LIMITS = {
  free: FREE_LIMITS,
  pro: { max_files: 50, max_mb: 500, max_mp: 100, video_minutes_per_month: 60, audio_minutes_per_month: 30 },
  "pro-annual": { max_files: 50, max_mb: 500, max_mp: 100, video_minutes_per_month: 60, audio_minutes_per_month: 30 },
  "pack-20": { max_files: 20, max_mb: 500, video_minutes_per_file: 10 },
};
const INTRO_TIERS = new Set(["pro"]);
const INTRO_COUPON_ID = "synthid-remover-first-month";
const SERVER_ONLY_EVENTS = new Set(["purchase", "refund", "paid_task", "checkout_started", "checkout_completed", "trial_task"]);
const SESSION_COOKIE = "shipsite_session";
const HINT_COOKIE = "shipsite_session_hint";
const STATE_COOKIE = "shipsite_oauth_state";
const RETURN_COOKIE = "shipsite_oauth_return";
const ENC = new TextEncoder();

import { settleTrialTask, TRIAL_POLICY_START } from "./trial-task.mjs";

/* ---------- small helpers ---------- */

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });

// `extra` carries Set-Cookie lines as plain strings (cookieLine()); the Workers
// runtime only accepts a sequence of [name, value] pairs in a headers init, so
// each string line is wrapped here — a bare string in the array threw
// "Incorrect type: the provided value is not of type 'Sequence'" and turned the
// OAuth start, callback and logout redirects into 500s (production tail,
// 2026-12-22). Duplicated set-cookie names are kept: the sequence init appends.
const redirect = (location, status = 302, extra = []) =>
  new Response(null, { status, headers: [["location", location], ...extra.map((line) => (Array.isArray(line) ? line : ["set-cookie", line]))] });

const hex = (bytes = 8) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function sha256hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", ENC.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cookieOf(request, name) {
  const header = request.headers.get("Cookie") ?? "";
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name && rest.length) return decodeURIComponent(rest.join("="));
  }
  return null;
}

const cookieLine = (name, value, maxAge, httpOnly = true) =>
  `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure${httpOnly ? "; HttpOnly" : ""}`;

const wantsJson = (request) =>
  (request.headers.get("Accept") ?? "").includes("application/json") || (request.headers.get("x-requested-with") ?? "") === "fetch";

const sameOriginReturn = (raw, origin) => {
  if (!raw) return null;
  try {
    const url = new URL(raw, origin);
    if (url.origin !== origin || !url.pathname.startsWith("/") || url.pathname.startsWith("/api/auth/")) return null;
    return url.pathname + url.search;
  } catch { return null; }
};

const now = () => new Date().toISOString();

/* ---------- the visitor key a rate limit counts on (never the raw address) ---------- */

async function visitorKeyOf(request, db) {
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (qaVisit) return `v:${(await sha256hex(qaVisit)).slice(0, 24)}`;
  const token = cookieOf(request, SESSION_COOKIE);
  if (token) return `s:${(await sha256hex(token)).slice(0, 24)}`;
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) return `i:${(await sha256hex(ip)).slice(0, 24)}`;
  return "a:anon";
}

async function rateLimited(db, table, column, key, windowMs, max) {
  const since = new Date(Date.now() - windowMs).toISOString();
  const match = key.includes("%") ? "LIKE" : "=";
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ${column} ${match} ? AND created_at > ?`).bind(key, since).first();
  return (row?.n ?? 0) >= max;
}

/* ---------- Stripe ---------- */

function stripeOf(env) {
  const key = env.SHIPSITE_ENVIRONMENT === "production" ? env.PAYMENT_SECRET_KEY : env.PAYMENT_TEST_SECRET_KEY;
  if (!key) return null;
  const mode = /^(sk|rk)_live_/.test(key) ? "live" : "test";
  return { key, mode };
}

async function stripeCall(pay, method, path, params) {
  const headers = { Authorization: `Bearer ${pay.key}` };
  let body;
  if (params) {
    body = new URLSearchParams(params);
    headers["Content-Type"] = "application/x-www-form-urlencoded";
  }
  const res = await fetch(`https://api.stripe.com/v1/${path}`, { method, headers, body });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

const priceCache = new Map();
async function priceForTier(pay, project, tier) {
  const cacheKey = `${pay.mode}:${tier}`;
  const hit = priceCache.get(cacheKey);
  if (hit && Date.now() - hit.at < 3600e3) return hit.value;
  const query = `active:'true' AND metadata['shipsite_project_id']:'${project}' AND metadata['shipsite_tier_id']:'${tier}'`;
  const res = await stripeCall(pay, "GET", `prices/search?query=${encodeURIComponent(query)}&limit=10`);
  const list = (res.ok ? res.data.data : []).sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
  // A price whose billing period does not match the tier (monthly/annual/one-time)
  // is not the tier's price: treat it as missing, never charge it.
    const wantInterval = tier === "pack-20" ? null : tier.endsWith("-annual") ? "year" : "month";
  const gotInterval = list[0]?.recurring?.interval ?? null;
  const value = list[0] && gotInterval === wantInterval ? list[0] : null;
  if (value) priceCache.set(cacheKey, { value, at: Date.now() });
  // Stripe prices created before the tier rename carry shipsite_tier_id
  // "pro-monthly": fall back to that price for the current "pro" tier.
  if (!value && tier === "pro") {
    const legacy = await priceForTier(pay, project, "pro-monthly");
    if (legacy) priceCache.set(cacheKey, { value: legacy, at: Date.now() });
    return legacy;
  }
  return value;
}

async function productMap(pay, project) {
  const query = `active:'true' AND metadata['shipsite_project_id']:'${project}'`;
  const res = await stripeCall(pay, "GET", `prices/search?query=${encodeURIComponent(query)}&limit=100`);
  const map = {};
  for (const price of res.ok ? res.data.data : []) {
    const tier = price.metadata?.shipsite_tier_id;
    if (tier && !map[tier]) map[tier] = price.product;
  }
  // Report the legacy "pro-monthly" product under the current "pro" tier.
  if (map["pro-monthly"] && !map["pro"]) map["pro"] = map["pro-monthly"];
  return map;
}

async function customerFor(pay, db, session, project) {
  const existing = await db
    .prepare("SELECT stripe_customer_id FROM shipsite_orders WHERE account_id = ? AND stripe_customer_id IS NOT NULL ORDER BY created_at DESC LIMIT 1")
    .bind(session.id)
    .first();
  if (existing?.stripe_customer_id) return existing.stripe_customer_id;
  const res = await stripeCall(pay, "POST", "customers", {
    email: session.user_email ?? undefined,
    name: undefined,
    "metadata[shipsite_project_id]": project,
  });
  return res.ok ? res.data.id : null;
}

async function hasPaidBefore(pay, customerId) {
  const res = await stripeCall(pay, "GET", `invoices?customer=${encodeURIComponent(customerId)}&status=paid&limit=1`);
  return Boolean(res.ok && res.data.data?.length);
}

async function ensureIntroCoupon(pay, project) {
  const params = {
    id: INTRO_COUPON_ID,
    amount_off: "600",
    currency: "usd",
    duration: "once",
    name: "Pro — $1 for your first month",
    "metadata[shipsite_project_id]": project,
    "metadata[shipsite_tier_id]": "pro",
  };
  const made = await stripeCall(pay, "POST", "coupons", params);
  if (made.ok || (await stripeCall(pay, "GET", `coupons/${INTRO_COUPON_ID}`)).ok) return INTRO_COUPON_ID;
  return null;
}

/* ---------- sessions and plans ---------- */

async function sessionRow(db, request) {
  if (!db) return null;
  const token = cookieOf(request, SESSION_COOKIE);
  if (!token) return null;
  const row = await db.prepare("SELECT id, user_sub, user_email, user_name, user_picture, expires_at FROM shipsite_sessions WHERE token_hash = ? LIMIT 1").bind(await sha256hex(token)).first();
  if (!row?.expires_at || row.expires_at <= now()) return null;
  return row;
}

async function activePlan(db, accountId) {
  if (!db || !accountId) return null;
  const row = await db
    .prepare("SELECT tier, billing_period, status, period_end, stripe_customer_id FROM shipsite_orders WHERE account_id = ? AND status = 'complete' ORDER BY created_at DESC LIMIT 1")
    .bind(accountId)
    .first();
  if (!row) return null;
  if (row.period_end && row.period_end <= now()) return null;
  return row;
}

const limitsFor = (tier) => TIER_LIMITS[tier] ?? FREE_LIMITS;

/**
 * Moves a signed-in visitor's completed purchases from their other account row
 * to this session's: the Worker matches its verified session email against the
 * email the provider reported on each completed checkout (fixtures-testable;
 * scripts/restore-fixture-test.mjs proves the same entitlement returns on
 * another device). Returns how many orders moved.
 */
export async function restoreGuestPurchases(db, session, nowFn) {
  const paidElsewhere = await db
    .prepare("SELECT * FROM shipsite_orders WHERE status = 'complete' AND email IS NOT NULL AND LOWER(email) = ? AND account_id <> ? ORDER BY created_at DESC")
    .bind(session.user_email.toLowerCase(), session.id)
    .all();
  let restored = 0;
  for (const order of paidElsewhere?.results ?? []) {
    if (order.period_end && order.period_end <= nowFn()) continue;
    const moved = await db
      .prepare("UPDATE shipsite_orders SET account_id = ?, updated_at = ? WHERE id = ? AND status = 'complete' AND account_id <> ?")
      .bind(session.id, nowFn(), order.id, session.id)
      .run();
    if (moved?.meta?.changes) restored += 1;
  }
  return restored;
}

const allPlans = () => Object.fromEntries(Object.entries(TIER_LIMITS).map(([tier, limits]) => [tier, { limits }]));

function periodEndFor(tier, from = Date.now()) {
  const d = new Date(from);
  if (tier === "pro-annual") d.setFullYear(d.getFullYear() + 1);
  else if (SUBSCRIPTION_TIERS.has(tier)) d.setMonth(d.getMonth() + 1);
  else d.setDate(d.getDate() + 30);
  return d.toISOString();
}

/* ---------- events ---------- */

async function writeEvent(db, idPrefix, name, path, props, sid = null) {
  if (!db) return;
  const clean = { ...props };
  if (!sid) for (const key of ["sid", "attempt_id"]) delete clean[key];
  try {
    await db.prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?,?,?,?,?,?)")
      .bind(idPrefix + hex(8), name, path, JSON.stringify(clean), sid, now())
      .run();
  } catch { /* the page keeps working without its log row */ }
}

/* ---------- server-only trial_task settlement ---------- */

// One trial_task row per logical job, written from SERVER evidence only: the
// intake just accepted a task_complete / task_error from the site's own browser
// kit, and the job's opening task_start row names it. access is free/paid from
// the entitlement actually reserved (activePlan, packs included), outcome is ok
// only for a usable delivery (a completed run), cost_micros is the actual total
// including retries (0 — this tool runs entirely in the browser; no paid server
// call exists on this path), allowance is the free limit per 30 days, and hit is
// 1 on the one settlement at which the account reaches that limit. No matching
// opening start: no settlement is written — a gap, never an invented record.
// Probes and QA visits (x-shipsite-probe / x-shipsite-qa-visit) are excluded,
// and the browser can never post trial_task itself: SERVER_ONLY_EVENTS rejects
// it with 400 above.
async function settleTrialTaskFromEnd(db, env, request, ctx, { name, sid, path }) {
  const run = (async () => {
    try {
      if (!db || !sid) return false;
      if (request.headers.get("x-shipsite-probe") || request.headers.get("x-shipsite-qa-visit")) return false;
      const session = await sessionRow(db, request);
      const plan = session ? await activePlan(db, session.id) : null;
      const access = plan ? "paid" : "free";
      const acct = session ? `s:${(await sha256hex(session.id)).slice(0, 24)}` : `v:${await visitorKeyOf(request, db)}`;
      // stableJobId: the logical job's opening task_start — the latest start of
      // this sid + path within the hour that is not a retry:true start, so a
      // retry and a replayed end both settle the same job, and the deterministic
      // id + INSERT OR IGNORE collapse them to one row.
      const since = new Date(Date.now() - 3600e3).toISOString();
      const start = await db
        .prepare("SELECT id FROM shipsite_events WHERE name = 'task_start' AND sid = ? AND path = ? AND props NOT LIKE '%\"retry\":true%' AND created_at > ? ORDER BY created_at DESC LIMIT 1")
        .bind(sid, path, since)
        .first();
      if (!start?.id) return false;
      return await settleTrialTask(db, env, {
        stableJobId: start.id,
        path,
        access,
        outcome: name === "task_complete" ? "ok" : "error",
        costMicros: 0,
        allowance: FREE_LIMITS.max_files,
        acct,
        policyStart: TRIAL_POLICY_START,
      });
    } catch { /* measurement never breaks the visitor's request */ return false; }
  })();
  if (ctx?.waitUntil) ctx.waitUntil(run); else await run;
}

/* ---------- the verified-payment grant, idempotent by order status ---------- */

// verifiedEmail is the buyer email Stripe itself reported (customer_details),
// filled onto the order at grant time — the only place an email lands on an
// order. It is what a later sign-in is matched against to restore a guest's
// purchase; nothing client-supplied ever writes this column.
async function grantOnce(db, order, stripeCustomerId, stripeSubscriptionId, payMode, verifiedEmail = null) {
  const periodEnd = order.period_end ?? periodEndFor(order.tier);
  const res = await db
    .prepare("UPDATE shipsite_orders SET status = 'complete', stripe_customer_id = ?, stripe_subscription_id = ?, period_end = ?, email = COALESCE(NULLIF(email, ''), ?), updated_at = ? WHERE id = ? AND status = 'pending'")
    .bind(stripeCustomerId ?? null, stripeSubscriptionId ?? null, periodEnd, verifiedEmail, now(), order.id)
    .run();
  if (!res.meta.changes) return false;
  const props = { plan_id: order.tier, order_id: order.id, amount_usd: order.amount_usd ?? null, provider: "stripe", mode: payMode };
  await writeEvent(db, "evs_", "checkout_completed", "/api/pay/webhook", props);
  await writeEvent(db, "evs_", "purchase", "/api/pay/webhook", props);
  return true;
}

/* ---------- webhook signature ---------- */

async function signatureOk(payloadText, header, secret) {
  const parts = {};
  for (const piece of (header ?? "").split(",")) {
    const [key, value] = piece.split("=");
    if (key && value) parts[key.trim()] = value.trim();
  }
  if (!parts.t || !parts.v1 || Math.abs(Date.now() / 1000 - Number(parts.t)) > 600) return false;
  const key = await crypto.subtle.importKey("raw", ENC.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, ENC.encode(`${parts.t}.${payloadText}`));
  const hexed = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  let diff = hexed.length ^ (parts.v1 ?? "").length;
  for (let i = 0; i < Math.min(hexed.length, parts.v1.length); i++) diff |= hexed.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}

/* ---------- Stripe fulfillment, shared by webhook and platform relay ---------- */

// Takes an ALREADY-VERIFIED Stripe event: no Stripe-Signature or OWNER_RELAY_SECRET
// work here. Both entry points (site webhook, platform relay) share it, so dedupe
// by Stripe event id and by business effect (order status guard, refund id) holds
// across both. Returns {received:true} only after the DB writes commit; false when
// the database is not bound; throws so the caller can answer 5xx.
export async function fulfillStripeEvent(event, env) {
  const db = env.DB ?? null;
  if (!db) return false;
  const pay = stripeOf(env);
  const project = env.SHIPSITE_PROJECT_ID ?? "";
  const type = event?.type ?? "";
  const object = event?.data?.object ?? {};
  // A project tag that is not ours: acknowledge without side effects.
  if (object.metadata?.shipsite_project_id && object.metadata.shipsite_project_id !== project) return { received: true };
  // Duplicate delivery of the same Stripe event: no second grant.
  if (event?.id) {
    const seen = await db.prepare("SELECT id FROM shipsite_events WHERE name = 'stripe_event' AND props LIKE ? LIMIT 1").bind(`%"${event.id}"%`).first();
    if (seen) return { received: true };
  }
  if (type === "checkout.session.completed") {
    const order = await db.prepare("SELECT * FROM shipsite_orders WHERE stripe_session_id = ? LIMIT 1").bind(object.id).first();
    if (order) await grantOnce(db, order, object.customer, object.subscription, pay?.mode ?? "test", object.customer_details?.email ?? null);
  } else if (type === "customer.subscription.deleted") {
    await db.prepare("UPDATE shipsite_orders SET status = 'canceled', updated_at = ? WHERE stripe_subscription_id = ? AND status = 'complete'").bind(now(), object.id).run();
  } else if (type === "charge.refunded") {
    const orderId = object.metadata?.order_id;
    const refundId = object.refunds?.data?.[0]?.id ?? object.id;
    if (orderId) {
      const seen = await db.prepare("SELECT id FROM shipsite_events WHERE name = 'refund' AND props LIKE ? LIMIT 1").bind(`%"${(refundId ?? "").slice(0, 40)}"%`).first();
      if (!seen) {
        await db.prepare("UPDATE shipsite_orders SET status = 'refunded', updated_at = ? WHERE id = ?").bind(now(), orderId).run();
        await writeEvent(db, "evs_", "refund", "/api/pay/webhook", { order_id: orderId, refund_id: refundId, plan_id: object.metadata?.shipsite_tier_id, amount_usd: (object.amount_refunded ?? 0) / 100, provider: "stripe", mode: pay?.mode ?? "test" });
      }
    }
  }
  // Mark the event done only after the writes above committed.
  if (event?.id) await writeEvent(db, "evs_", "stripe_event", "/api/pay/webhook", { event_id: event.id, type });
  return { received: true };
}

/* ---------- routes ---------- */

export async function handleApiRequest(request, env, ctx, apiUrl) {
  const path = apiUrl.pathname;
  const db = env.DB ?? null;
  const origin = apiUrl.origin;
  const method = request.method;

  // The IndexNow key file: the site announces its key at its own address.
  if (method === "GET" && env.INDEXNOW_KEY && path === `/${env.INDEXNOW_KEY}.txt`) {
    return new Response(`${env.INDEXNOW_KEY}\n`, { status: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  }
  if (!path.startsWith("/api/")) return null;

  const pay = stripeOf(env);
  const project = env.SHIPSITE_PROJECT_ID ?? "";

  /* ----- sign-in (Google) ----- */
  if (path === "/api/auth/config" && method === "GET") {
    return json({ sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), provider: "google" });
  }

  if (path === "/api/auth/google/start" && method === "GET") {
    const script = wantsJson(request);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
      return script ? json({ error: "google_auth_not_configured" }, 409) : redirect(`${origin}/?sign_in=google_auth_not_configured`, 302);
    }
    const returnTo = sameOriginReturn(apiUrl.searchParams.get("returnTo"), origin) ?? "/";
    const state = hex(16);
    const nonce = hex(16);
    const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    auth.searchParams.set("redirect_uri", `${origin}/api/auth/google/callback`);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("scope", "openid email profile");
    auth.searchParams.set("state", state);
    auth.searchParams.set("nonce", nonce);
    auth.searchParams.set("prompt", "select_account");
    return redirect(auth.toString(), 302, [cookieLine(STATE_COOKIE, `${state}.${nonce}`, 600), cookieLine(RETURN_COOKIE, returnTo, 600, false)]);
  }

  if (path === "/api/auth/google/callback" && method === "GET") {
    const code = apiUrl.searchParams.get("code");
    if (!code) return json({ error: "invalid_code" }, 400);
    // CSRF: the state the visitor carries back must be the one we issued.
    const [expectedState, expectedNonce] = (cookieOf(request, STATE_COOKIE) ?? "").split(".");
    if (!expectedState || apiUrl.searchParams.get("state") !== expectedState) return json({ error: "invalid_state" }, 400);
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !db) return json({ error: "google_auth_not_configured" }, 503);
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json().catch(() => ({}));
    const idToken = tokens?.id_token?.split(".")[1];
    if (!tokenRes.ok || !idToken) return json({ error: "invalid_code" }, 400);
    let claims = {};
    const b64 = idToken.replace(/-/g, "+").replace(/_/g, "/");
    try { claims = JSON.parse(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4))); } catch { return json({ error: "invalid_code" }, 400); }
    const email = String(claims.email ?? "");
    if (!email) return json({ error: "invalid_code" }, 400);
    if (expectedNonce && claims.nonce !== expectedNonce) return json({ error: "invalid_nonce" }, 400);
    const token = hex(24);
    await db.prepare("INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, user_name, user_picture, expires_at, created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(`acc_${hex(8)}`, await sha256hex(token), String(claims.sub ?? ""), email, String(claims.name ?? ""), /^https:\/\//.test(String(claims.picture ?? "")) ? String(claims.picture) : null, new Date(Date.now() + 30 * 86400e3).toISOString(), now())
      .run();
    const returnTo = sameOriginReturn(cookieOf(request, RETURN_COOKIE), origin) ?? "/";
    return redirect(returnTo, 303, [cookieLine(SESSION_COOKIE, token, 30 * 86400), cookieLine(HINT_COOKIE, "1", 30 * 86400, false), `${STATE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`, `${RETURN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`]);
  }

  if (path === "/api/auth/me" && method === "GET") {
    const session = await sessionRow(db, request);
    if (!session) return json({ signed_in: false, signedIn: false }, 401);
    const plan = await activePlan(db, session.id);
    return json({
      signed_in: true,
      signedIn: true,
      user: { email: session.user_email, name: session.user_name ?? null, picture: session.user_picture ?? null },
      email: session.user_email,
      plan: plan?.tier ?? "free",
      subscription: Boolean(plan && SUBSCRIPTION_TIERS.has(plan.tier)),
    });
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const clear = [`${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`, `${HINT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`, `${RETURN_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure`];
    // Revoke the row, not only the cookie: a session written by the platform
    // auth module (same table) must stop working on every entry point.
    const token = cookieOf(request, SESSION_COOKIE);
    if (token && db) await db.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(await sha256hex(token)).run();
    if (wantsJson(request)) return json({ signed_in: false }, 200, clear);
    return redirect(sameOriginReturn(request.headers.get("Referer"), origin) ?? "/", 303, clear);
  }

  /* ----- payments ----- */
  if (path === "/api/pay/status" && method === "GET") {
    const products = pay ? await productMap(pay, project) : {};
    return json({
      keysBound: Boolean(pay),
      mode: pay ? pay.mode : env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test",
      project,
      provider: env.PAYMENT_PROVIDER ?? "stripe",
      products,
    });
  }

  if (path === "/api/pay/checkout" && method === "GET") {
    const tier = apiUrl.searchParams.get("plan") ?? "";
    if (!PAID_TIERS.includes(tier)) return json({ error: "bad_request" }, 400);
    if (!pay) return json({ error: "stripe_not_connected" }, 503);
    if (!db) return json({ error: "database_not_bound" }, 503);
    // Guest checkout: free use and buying never require sign-in. A signed-out
    // visitor checks out against a stable visitor key; the entitlement is
    // granted later only from the provider's verified session (never from the
    // return URL), and the paid email is stored then for the restore match.
    const session = await sessionRow(db, request);
    const accountKey = session ? session.id : `v:${await visitorKeyOf(request, db)}`;
    const price = await priceForTier(pay, project, tier);
    if (!price) return json({ error: "price_not_configured" }, 503);
    const customerId = await customerFor(pay, db, session ?? { id: accountKey, user_email: null }, project);
    let couponId = null;
    let offerId = "";
    if (INTRO_TIERS.has(tier) && customerId && !(await hasPaidBefore(pay, customerId))) {
      couponId = await ensureIntroCoupon(pay, project);
      if (couponId) offerId = "pro-intro";
    }
    const orderId = `ord_${hex(8)}`;
    const params = {
      mode: SUBSCRIPTION_TIERS.has(tier) ? "subscription" : "payment",
      "line_items[0][price]": price.id,
      "line_items[0][quantity]": "1",
      success_url: `${origin}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pricing/`,
      client_reference_id: accountKey,
      "metadata[shipsite_project_id]": project,
      "metadata[shipsite_tier_id]": tier,
      "metadata[order_id]": orderId,
    };
    if (customerId) params.customer = customerId;
    else if (session?.user_email) params.customer_email = session.user_email;
    if (SUBSCRIPTION_TIERS.has(tier)) {
      params["subscription_data[metadata][shipsite_project_id]"] = project;
      params["subscription_data[metadata][shipsite_tier_id]"] = tier;
      params["subscription_data[metadata][order_id]"] = orderId;
    } else {
      // One-off purchases carry the same trio on the payment intent, so the
      // charge.refunded webhook can find the order without a session lookup.
      params["payment_intent_data[metadata][shipsite_project_id]"] = project;
      params["payment_intent_data[metadata][shipsite_tier_id]"] = tier;
      params["payment_intent_data[metadata][order_id]"] = orderId;
    }
    if (couponId) params["discounts[0][coupon]"] = couponId;
    let made = await stripeCall(pay, "POST", "checkout/sessions", params);
    // Stripe refuses an unrestricted session while no payment methods are
    // activated on the account ("No valid payment method types..."); retry once
    // restricted to card so the hosted checkout page still opens.
    if (!made.ok && /no valid payment method types/i.test(made.data?.error?.message ?? "")) {
      made = await stripeCall(pay, "POST", "checkout/sessions", { ...params, "allowed_payment_method_types[]": "card" });
    }
    if (!made.ok || !made.data.url) return json({ error: "checkout_failed" }, 502);
    await db.prepare("INSERT INTO shipsite_orders (id, account_id, stripe_customer_id, stripe_session_id, tier, billing_period, status, email, amount_usd, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(orderId, accountKey, customerId, made.data.id, tier, PERIOD_OF[tier] ?? null, "pending", session?.user_email ?? null, (price.unit_amount ?? 0) / 100, now(), now())
      .run();
    const probe = request.headers.get("x-shipsite-probe");
    const props = { plan_id: tier, offer_id: offerId || undefined, order_id: orderId, provider: "stripe", mode: pay.mode, ...(probe ? { probe: probe.slice(0, 40) } : {}) };
    if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
    await writeEvent(db, "evs_", "checkout_started", "/api/pay/checkout", props);
    return redirect(made.data.url, 303);
  }

  if (path === "/api/pay/return" && method === "GET") {
    const sid = apiUrl.searchParams.get("session_id");
    if (!sid) return json({ error: "bad_request" }, 400);
    if (!pay || !db) return json({ error: "stripe_not_connected" }, 503);
    const made = await stripeCall(pay, "GET", `checkout/sessions/${encodeURIComponent(sid)}`);
    if (!made.ok) return json({ error: made.data?.error?.code === "resource_missing" ? "bad_request" : "provider_error" }, made.ok ? 200 : 400);
    if (made.data.metadata?.shipsite_project_id !== project) return json({ error: "bad_request" }, 400);
    const order = await db.prepare("SELECT * FROM shipsite_orders WHERE stripe_session_id = ? LIMIT 1").bind(sid).first();
    if (!order) return json({ error: "bad_request" }, 400);
    const paid = made.data.payment_status === "paid" || made.data.status === "complete";
    if (paid) await grantOnce(db, order, made.data.customer, made.data.subscription, pay.mode, made.data.customer_details?.email ?? null);
    const status = paid ? "complete" : (order.status === "complete" ? "complete" : "pending");
    if (wantsJson(request)) return json({ status, plan: order.tier, paid: status === "complete" });
    return redirect(`${origin}/pricing/`, 303);
  }

  if (path === "/api/pay/webhook" && method === "POST") {
    const secret = env.STRIPE_WEBHOOK_SECRET;
    const payloadText = await request.text();
    if (!secret || !(await signatureOk(payloadText, request.headers.get("Stripe-Signature"), secret))) {
      return json({ error: "bad_signature" }, 400);
    }
    if (!db) return json({ error: "database_not_bound" }, 503);
    let event = {};
    try { event = JSON.parse(payloadText); } catch { return json({ error: "bad_request" }, 400); }
    // The signature above is the only trust step here: fulfillment itself is
    // shared with the platform relay, so both entry points behave identically.
    const done = await fulfillStripeEvent(event, env);
    if (done === false) return json({ error: "fulfill_failed" }, 500);
    return json({ received: true });
  }

  if (path === "/api/pay/plan" && method === "GET") {
    const sid = apiUrl.searchParams.get("session_id");
    if (sid && pay && db) {
      const order = await db.prepare("SELECT tier, status FROM shipsite_orders WHERE stripe_session_id = ? LIMIT 1").bind(sid).first();
      if (order) return json({ status: order.status, plan: order.tier, paid: order.status === "complete" });
      const made = await stripeCall(pay, "GET", `checkout/sessions/${encodeURIComponent(sid)}`);
      if (made.ok) return json({ status: made.data.payment_status === "paid" ? "complete" : "pending", plan: made.data.metadata?.shipsite_tier_id ?? null, paid: made.data.payment_status === "paid" });
      return json({ status: "pending", plan: null, paid: false });
    }
    const session = await sessionRow(db, request);
    // A guest's entitlement lives on their visitor key, so a purchase made
    // signed out still shows its plan and limits here.
    const plan = session
      ? await activePlan(db, session.id)
      : db ? await activePlan(db, `v:${await visitorKeyOf(request, db)}`) : null;
    return json({
      paid: Boolean(plan),
      plan: plan?.tier ?? null,
      tier: plan?.tier ?? "free",
      limits: limitsFor(plan?.tier ?? "free"),
      used: {},
      plans: allPlans(),
      offers: [],
    });
  }

  if (path === "/api/pay/portal" && method === "GET") {
    if (!pay) return json({ error: "stripe_not_connected" }, 503);
    if (!db) return json({ error: "database_not_bound" }, 503);
    const session = await sessionRow(db, request);
    if (!session) {
      const returnTo = `${origin}${path}`;
      return wantsJson(request) ? json({ error: "sign_in_required" }, 401) : redirect(`${origin}/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`, 302);
    }
    const plan = await activePlan(db, session.id);
    let customerId = plan?.stripe_customer_id ?? null;
    if (!customerId) customerId = await customerFor(pay, db, session, project);
    if (!customerId) return json({ error: "stripe_not_connected" }, 503);
    const made = await stripeCall(pay, "POST", "billing_portal/sessions", { customer: customerId, return_url: `${origin}/pricing/` });
    if (!made.ok || !made.data.url) return json({ error: "portal_failed" }, 502);
    return wantsJson(request) ? json({ url: made.data.url }) : redirect(made.data.url, 303);
  }

  /* ----- purchase recovery (another device) ----- */
  if (path === "/api/pay/restore" && method === "POST") {
    // A signed-in visitor recovers purchases made on another device: the
    // Worker matches its verified session email server-side against the email
    // the provider reported on each completed checkout. No client-supplied
    // email, order id or return URL can grant anything.
    if (!pay) return json({ error: "stripe_not_connected" }, 503);
    if (!db) return json({ error: "database_not_bound" }, 503);
    const session = await sessionRow(db, request);
    if (!session?.user_email) {
      const returnTo = `${origin}/pricing/`;
      return wantsJson(request) ? json({ error: "sign_in_required" }, 401) : redirect(`${origin}/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`, 302);
    }
    const restored = await restoreGuestPurchases(db, session, now);
    const plan = await activePlan(db, session.id);
    return json({ ok: true, restored, paid: Boolean(plan), tier: plan?.tier ?? "free" });
  }

  /* ----- contact, waitlist, events ----- */
  if (path === "/api/_site/contact" && method === "POST") {
    if (!db) return json({ error: "database_not_bound" }, 503);
    let body = {};
    try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
    const email = String(body?.email ?? "").trim();
    const message = String(body?.message ?? "").trim();
    const name = String(body?.name ?? "").trim().slice(0, 200);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2 || message.length > 10000) return json({ error: "bad_request" }, 400);
    const vk = await visitorKeyOf(request, db);
    if (await rateLimited(db, "shipsite_contact_messages", "payload", `%"vk":"${vk}"%`, 10 * 60000, 5)) return json({ error: "rate_limited" }, 429);
    const referer = request.headers.get("Referer");
    let pathOnSite = "/";
    try { pathOnSite = new URL(referer ?? "/", origin).pathname; } catch { /* keep the root */ }
    const inserted = await db.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?,?,?,?)")
      .bind(`msg_${hex(8)}`, pathOnSite, JSON.stringify({ name: name || undefined, email, message, vk }), now())
      .run();
    // Success is the stored row: report it, so a caller never reads ok:true
    // as delivery without one.
    if (!inserted?.meta?.changes) return json({ ok: false, stored: false, error: "not_stored" }, 500);
    return json({ ok: true, stored: true });
  }

  if (path === "/api/waitlist" && method === "POST") {
    if (!db) return json({ error: "database_not_bound" }, 503);
    let body = {};
    try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
    const email = String(body?.email ?? "").trim();
    const source = String(body?.source ?? "").slice(0, 80);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "bad_request" }, 400);
    const vk = await visitorKeyOf(request, db);
    if (await rateLimited(db, "shipsite_waitlist_signups", "visitor_key", vk, 10 * 60000, 8)) return json({ error: "rate_limited" }, 429);
    try {
      await db.prepare("INSERT INTO shipsite_waitlist_signups (email, source, visitor_key, created_at) VALUES (?,?,?,?)").bind(email, source, vk, now()).run();
    } catch (error) {
      if (!String(error?.message ?? "").includes("UNIQUE")) throw error;
    }
    return json({ ok: true });
  }

  if (path === "/api/_site/events" && method === "POST") {
    if (!db) return json({ ok: true });
    let body = {};
    try { body = JSON.parse(await request.text()); } catch { return json({ error: "bad_request" }, 400); }
    const events = Array.isArray(body?.events) ? body.events : [body];
    for (const one of events.slice(0, 20)) {
      const name = String(one?.name ?? "");
      if (!name) continue;
      if (SERVER_ONLY_EVENTS.has(name)) return json({ error: "forbidden" }, 400);
      const sid = typeof one?.sid === "string" && one.sid ? one.sid.slice(0, 64) : null;
      const props = one?.props && typeof one.props === "object" ? one.props : {};
      const pathOnSite = String(one?.path ?? "/").slice(0, 200);
      await writeEvent(db, "evt_", name.slice(0, 60), pathOnSite, props, sid);
      // Server-only settlement of the trial_task measurement: never delays the
      // visitor's answer (waitUntil when the runtime gives one).
      if (name === "task_complete" || name === "task_error") {
        await settleTrialTaskFromEnd(db, env, request, ctx, { name, sid, path: pathOnSite });
      }
    }
    return new Response(null, { status: 204 });
  }

  return json({ error: "not_found" }, 404);
}
