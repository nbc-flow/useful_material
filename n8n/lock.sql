-- Run in a dedicated database or schema, NOT in n8n's internal tables.
CREATE TABLE IF NOT EXISTS useful_material_lock (
 lock_name text PRIMARY KEY CHECK (lock_name='write'),
 owner text NOT NULL,
 acquired_at timestamptz NOT NULL DEFAULT now()
);
-- Grant SELECT, INSERT, DELETE to a dedicated n8n credential user only.
-- Inspect: SELECT * FROM useful_material_lock;
-- Recovery only after verifying that the owning execution AND any HTTP upload have definitively stopped:
-- DELETE FROM useful_material_lock WHERE lock_name='write' AND owner='<verified execution id>';

-- Isolated fixed-window login budget: no password, token or plaintext username.
CREATE TABLE IF NOT EXISTS useful_material_login_budget (
 scope text NOT NULL,
 bucket timestamptz NOT NULL,
 attempts integer NOT NULL CHECK (attempts > 0),
 expires_at timestamptz NOT NULL,
 PRIMARY KEY (scope,bucket)
);
-- Grant SELECT, INSERT, UPDATE, DELETE on this second technical table.
