CREATE TABLE IF NOT EXISTS star_purchases (
  id TEXT PRIMARY KEY,
  public_uid TEXT NOT NULL,
  request_id TEXT NOT NULL,
  pack_id TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK(amount > 0),
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved')),
  sequence INTEGER,
  approved_at TEXT,
  approved_by TEXT,
  UNIQUE(public_uid, request_id),
  UNIQUE(public_uid, sequence),
  CHECK ((status = 'pending' AND sequence IS NULL AND approved_at IS NULL AND approved_by IS NULL)
      OR (status = 'approved' AND sequence > 0 AND sequence IS NOT NULL AND approved_at IS NOT NULL AND approved_by IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS star_purchases_review ON star_purchases(status,created_at,id);
