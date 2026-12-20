-- The site's own database: Google sign-in sessions, Stripe orders and price-plan
-- rows, the launch waitlist, and the platform-fixed contact inbox shape.
-- shipsite_sessions' columns are the contract QA signs a test buyer in with:
-- (id, token_hash = the token's SHA-256 hex, user_sub, user_email, expires_at).
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  user_sub TEXT,
  user_email TEXT,
  user_name TEXT,
  user_picture TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON shipsite_sessions(token_hash);

-- One row per checkout: pending at redirect, complete once payment is verified
-- (by the return route or the webhook, whichever verifies first — the status
-- guard makes the grant idempotent, so the plan is granted once).
CREATE TABLE IF NOT EXISTS shipsite_orders (
  id TEXT PRIMARY KEY,
  account_id TEXT,
  stripe_customer_id TEXT,
  stripe_session_id TEXT,
  stripe_subscription_id TEXT,
  tier TEXT NOT NULL,
  billing_period TEXT,
  status TEXT NOT NULL,
  email TEXT,
  amount_usd REAL,
  period_end TEXT,
  created_at TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_account ON shipsite_orders(account_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_stripe_session ON shipsite_orders(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_orders_subscription ON shipsite_orders(stripe_subscription_id);

-- The tier -> Stripe price map, written when prices are made or changed.
CREATE TABLE IF NOT EXISTS shipsite_plans (
  id TEXT PRIMARY KEY,
  stripe_price_id TEXT,
  stripe_product_id TEXT,
  tier TEXT,
  billing_period TEXT,
  active INTEGER DEFAULT 1
);

-- One signup per unique email; a repeat POST answers ok and changes nothing.
CREATE TABLE IF NOT EXISTS shipsite_waitlist_signups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  source TEXT,
  visitor_key TEXT,
  created_at TEXT NOT NULL
);
