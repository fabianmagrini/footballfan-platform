CREATE TABLE IF NOT EXISTS job_receipts (
 job_key text PRIMARY KEY CHECK(length(trim(job_key)) BETWEEN 1 AND 256),
 completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS job_outbox (
 job_key text PRIMARY KEY REFERENCES job_receipts(job_key),
 delivery_id text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 dispatched_at timestamptz
);
