#!/usr/bin/env bash
# Applies supabase.sql and every migration, in order, to a fresh database on a plain
# PostgreSQL server and fails if any statement errors. Used by CI and for local checks.
#
# Connection settings come from the usual PG* environment variables (PGHOST, PGPORT,
# PGUSER, PGPASSWORD). Defaults target the GitHub Actions postgres service.
set -euo pipefail
cd "$(dirname "$0")/.."

export PGHOST="${PGHOST:-localhost}"
export PGPORT="${PGPORT:-5432}"
export PGUSER="${PGUSER:-postgres}"
DB="${VALIDATE_DB:-lightkpr_validate}"

psql -v ON_ERROR_STOP=1 -q -d postgres -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$1"; }

# Roles are cluster-wide; ignore "already exists" on repeated runs.
psql -q -d "$DB" -f scripts/sql/stub_supabase.sql 2>&1 | grep -v "already exists" || true

# pg_cron is not available on a stock PostgreSQL; the stub provides cron.schedule().
sed 's/^create extension if not exists pg_cron;/-- (pg_cron skipped: not available locally)/' supabase.sql > /tmp/supabase_base.sql
echo "== supabase.sql"; run /tmp/supabase_base.sql
for f in supabase/migrations/*.sql; do
  echo "== $(basename "$f")"; run "$f"
done
# Idempotency: hardening migrations (014+) must be re-runnable.
for f in supabase/migrations/01[4-9]*.sql; do
  echo "== re-apply $(basename "$f") (idempotency)"; run "$f"
done

# Behavioural assertions: only those whose migration exists on this branch.
for f in scripts/sql/assertions/*.sql; do
  num=$(basename "$f" | cut -d_ -f1)
  if [ "$num" = "000" ] || ls supabase/migrations/${num}_*.sql >/dev/null 2>&1; then
    echo "== assertions $(basename "$f")"; run "$f"
  fi
done
echo "All migrations applied successfully."
