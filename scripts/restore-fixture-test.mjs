// Offline fixtures only — no network, no provider, no real order rows.
// Proves the same entitlement returns on another device: the signed-in
// session's verified email is matched server-side against the email recorded
// on completed checkouts, case-insensitively; expired, pending, other-email
// and already-owned orders are left alone.
//   node scripts/restore-fixture-test.mjs
import { restoreGuestPurchases } from "../backend/api.mjs";

const FUTURE = "2030-01-01T00:00:00.000Z";
const PAST = "2020-01-01T00:00:00.000Z";

// A minimal in-memory D1 stub: prepare().bind().all()/run() with meta.changes,
// matching only the two statements restoreGuestPurchases issues.
function makeDb(seedOrders) {
  const orders = seedOrders.map((o) => ({ ...o }));
  return {
    orders,
    prepare(sql) {
      const binds = [];
      return {
        bind(...args) { binds.push(...args); return this; },
        async all() {
          if (sql.includes("SELECT * FROM shipsite_orders")) {
            const [emailLower, accountId] = binds;
            return {
              results: orders.filter(
                (o) => o.status === "complete" && o.email != null && o.email.toLowerCase() === emailLower && o.account_id !== accountId,
              ),
            };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes("UPDATE shipsite_orders SET account_id")) {
            const [accountId, updatedAt, id] = binds;
            const o = orders.find((x) => x.id === id);
            if (o && o.status === "complete" && o.account_id !== accountId) {
              o.account_id = accountId;
              o.updated_at = updatedAt;
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

let failed = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "OK" : "FAIL"}: ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed += 1;
};

const sessionB = { id: "sess-device-b", user_email: "BUYER@example.com" };
const baseOrders = [
  { id: "o1-cross-device", account_id: "sess-device-a", status: "complete", email: "buyer@example.com", tier: "pro-monthly", billing_period: "monthly", period_end: FUTURE },
  { id: "o2-other-email", account_id: "sess-device-a", status: "complete", email: "other@example.com", tier: "studio-annual", billing_period: "annual", period_end: FUTURE },
  { id: "o3-expired", account_id: "sess-device-a", status: "complete", email: "buyer@example.com", tier: "batch-pass", billing_period: "once", period_end: PAST },
  { id: "o4-pending", account_id: "sess-device-a", status: "pending", email: "buyer@example.com", tier: "pro-monthly", billing_period: "monthly", period_end: null },
  { id: "o5-already-own", account_id: "sess-device-b", status: "complete", email: "buyer@example.com", tier: "pro-annual", billing_period: "annual", period_end: FUTURE },
];

// 1. Cross-device entitlement returns via verified-email match (case-insensitive).
const db = makeDb(baseOrders);
const restored = await restoreGuestPurchases(db, sessionB, () => "2027-06-01T00:00:00.000Z");
check("cross-device order restored (case-insensitive email match)", restored === 1, `restored=${restored}`);
const after = Object.fromEntries(db.orders.map((o) => [o.id, o.account_id]));
check("o1 moved to device B's session", after["o1-cross-device"] === "sess-device-b", after["o1-cross-device"]);
check("o2 (different email) untouched", after["o2-other-email"] === "sess-device-a", after["o2-other-email"]);
check("o3 (expired) untouched", after["o3-expired"] === "sess-device-a", after["o3-expired"]);
check("o4 (pending) never matched", after["o4-pending"] === "sess-device-a", after["o4-pending"]);
check("o5 (already this account) untouched", after["o5-already-own"] === "sess-device-b", after["o5-already-own"]);

// 2. A second run grants nothing more (idempotent: everything is now owned).
const restoredAgain = await restoreGuestPurchases(db, sessionB, () => FUTURE);
check("second restore grants nothing further", restoredAgain === 0, `restored=${restoredAgain}`);

if (failed) {
  console.error(`${failed} fixture assertion(s) failed`);
  process.exit(1);
}
console.log("restore-fixture-test: all assertions passed");
