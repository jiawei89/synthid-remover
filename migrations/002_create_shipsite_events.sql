-- The site's event log. The Worker's own code writes the selling funnel's
-- server events (checkout_started, checkout_completed, purchase, refund) with
-- "evs_" ids; the browser kit's aggregate task events land here with "evt_"
-- ids. A consented session event may carry its sid; aggregate rows keep NULL
-- and never carry a sid, attempt_id or checkout reference.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  sid TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_name ON shipsite_events(name, created_at);
