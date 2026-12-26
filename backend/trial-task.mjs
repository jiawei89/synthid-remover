// Server-only trial_task settlement (project prj_9de59a62-4eb): one row per
// LOGICAL job into the existing shipsite_events table. The id is deterministic
// — `evs_` + the first 16 lowercase hex of SHA-256 over the UTF-8 JSON array
// ["trial_task", projectId, stableJobId] — so a retry and a replayed end event
// settle the same row and INSERT OR IGNORE collapses them to exactly one.
// Called only from the site's own /api/_site/events intake on the server,
// never from a browser: `trial_task` is in SERVER_ONLY_EVENTS, so a browser
// posting it gets 400 before anything is written.
//
// Field rules (fixed by the measurement policy):
// - access     free/paid from the ACTUAL entitlement reserved server-side
//              (shipsite_orders status='complete', packs included) — never
//              inferred from lane, page claims, price or the current plan.
// - outcome    ok only for a usable delivery (the intake accepted the kit's
//              task_complete), else error.
// - cost_micros the actual total USD millionths incl. retries — the tool runs
//              entirely in the browser with no paid server call, so 0.
// - allowance  the free limit per 30 days (FREE_LIMITS.max_files).
// - hit        1 on the one row where the account reaches the free limit
//              (the allowance-th completed free task in the trailing 30 days),
//              else 0.
// - covered_from ISO: continuous complete measurement under this policy begins
//              with this code; nothing earlier is claimed.
// Unknowns are null. No trustworthy settlement (no opening task_start) writes
// nothing: a gap is reported, never invented.

const ENC = new TextEncoder();

// The policy window opens with this module; every row carries it. Override
// with the TRIAL_POLICY_START var only if the owner moves the policy date.
export const TRIAL_POLICY_START = "2026-12-23T00:00:00Z";

async function sha256hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", ENC.encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function trialTaskId(projectId, stableJobId) {
  return "evs_" + (await sha256hex(JSON.stringify(["trial_task", projectId ?? "", stableJobId]))).slice(0, 16);
}

export async function settleTrialTask(db, env, input) {
  if (!db || !input?.stableJobId) return false;
  const projectId = String(env?.SHIPSITE_PROJECT_ID ?? "");
  const id = await trialTaskId(projectId, input.stableJobId);
  const createdAt = new Date().toISOString();
  const acct = String(input.acct ?? "").slice(0, 64);
  const allowance = Number.isFinite(input.allowance) ? input.allowance : null;
  let hit = 0;
  if (input.access === "free" && input.outcome === "ok" && allowance > 0 && acct) {
    const prior = await db
      .prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'trial_task' AND props LIKE ? AND props LIKE ? AND props LIKE ? AND created_at > ?")
      .bind(`%"acct":"${acct}"%`, '%"access":"free"%', '%"outcome":"ok"%', new Date(Date.now() - 30 * 86400000).toISOString())
      .first();
    hit = (prior?.n ?? 0) + 1 === allowance ? 1 : 0;
  }
  const props = {
    access: input.access ?? null,
    outcome: input.outcome ?? null,
    cost_micros: Number.isFinite(input.costMicros) ? input.costMicros : null,
    allowance,
    hit,
    covered_from: input.policyStart ?? TRIAL_POLICY_START,
    job: String(input.stableJobId).slice(0, 80),
    ...(acct ? { acct } : {}),
  };
  try {
    await db
      .prepare("INSERT OR IGNORE INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?, 'trial_task', ?, ?, NULL, ?)")
      .bind(id, String(input.path ?? "/").slice(0, 200), JSON.stringify(props), createdAt)
      .run();
    return true;
  } catch {
    return false;
  }
}
