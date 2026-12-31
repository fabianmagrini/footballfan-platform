-- The enclosing transaction commits the business change and its acknowledgement together.
CREATE TABLE member_receipts (
  actor_hash text NOT NULL,
  request_id uuid NOT NULL,
  fingerprint text NOT NULL,
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actor_hash, request_id)
);
ALTER TABLE closed_accounts ADD COLUMN closure_request uuid;
