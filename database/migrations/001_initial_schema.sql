-- Migration 001: Initial CivicConnect Schema (PostgreSQL)
-- Run via: psql $DATABASE_URL -f database/migrations/001_initial_schema.sql

BEGIN;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version     VARCHAR(64) PRIMARY KEY,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

\i ../schema.sql

INSERT INTO schema_migrations (version)
VALUES ('001_initial_schema')
ON CONFLICT (version) DO NOTHING;

COMMIT;
