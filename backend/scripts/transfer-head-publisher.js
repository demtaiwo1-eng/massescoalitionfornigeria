"use strict";

/**
 * One-time, guarded Head Publisher identity transfer for MCN Production.
 * Runs from backend/package.json prestart only when MCN_TRANSFER_PUBLISHER_ON_START=true.
 * Requires the verified MCN Supabase connection and target credentials in Render env vars.
 * Never prints credentials or database URLs.
 */
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const enabled = process.env.MCN_TRANSFER_PUBLISHER_ON_START === "true";
if (!enabled) process.exit(0);

const databaseUrl = process.env.SUPABASE_DATABASE_URL;
const targetEmail = String(process.env.MCN_PUBLISHER_TARGET_EMAIL || "").trim().toLowerCase();
const targetPassword = process.env.MCN_PUBLISHER_TARGET_PASSWORD || "";
const expectedProjectRef = "wprgaglcaxwqtzqbqvwb";

if (!databaseUrl) throw new Error("Publisher transfer stopped: SUPABASE_DATABASE_URL is required.");
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) throw new Error("Publisher transfer stopped: target email is invalid.");
if (targetPassword.length < 14 || targetPassword.length > 200) throw new Error("Publisher transfer stopped: target password must be 14–200 characters.");

let parsed;
try { parsed = new URL(databaseUrl); } catch { throw new Error("Publisher transfer stopped: invalid Supabase database URL."); }
const host = parsed.hostname.toLowerCase();
const username = decodeURIComponent(parsed.username || "");
const correctProject =
  host === `db.${expectedProjectRef}.supabase.co` ||
  (host.endsWith(".pooler.supabase.com") && username.includes(expectedProjectRef));
if (!correctProject) throw new Error("Publisher transfer stopped: database URL is not the verified MCN Production Supabase project.");

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
  max: 1,
  connectionTimeoutMillis: 10000,
  statement_timeout: 15000
});

async function main() {
  const client = await pool.connect();
  let inTransaction = false;
  try {
    const db = await client.query("SELECT current_database() AS name");
    if (db.rows[0]?.name !== "postgres") throw new Error("Unexpected database; transfer aborted.");

    await client.query("BEGIN");
    inTransaction = true;
    await client.query("SELECT pg_advisory_xact_lock(734921109)");

    const existingTarget = await client.query(
      "SELECT id,role,is_active,registration_status FROM public.newsroom_users WHERE lower(email)=lower($1) FOR UPDATE",
      [targetEmail]
    );
    if (existingTarget.rowCount) {
      const target = existingTarget.rows[0];
      const activePublisher = target.role === "publisher" && target.is_active && target.registration_status === "approved";
      const publisherCount = await client.query(
        "SELECT count(*)::int AS count FROM public.newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved'"
      );
      if (activePublisher && publisherCount.rows[0].count === 1) {
        await client.query("COMMIT");
        inTransaction = false;
        process.stdout.write("MCN Head Publisher identity is already transferred and verified. No changes needed.\n");
        return;
      }
      throw new Error("Target email already belongs to another or inactive account; transfer aborted.");
    }

    const publishers = await client.query(
      "SELECT id,email FROM public.newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved' ORDER BY created_at ASC LIMIT 2 FOR UPDATE"
    );
    if (publishers.rowCount !== 1) throw new Error("Expected exactly one active approved Publisher account; transfer aborted.");
    const publisher = publishers.rows[0];

    const hash = await bcrypt.hash(targetPassword, 12);
    await client.query(
      "UPDATE public.newsroom_users SET email=$2,full_name='Head Publisher',password_hash=$3,role='publisher',is_active=true,registration_status='approved',updated_at=now() WHERE id=$1",
      [publisher.id, targetEmail, hash]
    );
    await client.query(
      "UPDATE public.newsroom_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1 AND revoked_at IS NULL",
      [publisher.id]
    );
    await client.query(
      "INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES($1,'publisher_identity_transferred','user',$1::text,$2::jsonb)",
      [publisher.id, JSON.stringify({ targetEmail, previousEmailChanged: true, sessionsRevoked: true })]
    );
    await client.query("COMMIT");
    inTransaction = false;
    process.stdout.write("MCN Head Publisher identity transfer completed successfully.\n");
  } catch (error) {
    if (inTransaction) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(async error => {
  console.error("MCN publisher identity transfer failed:", error.message);
  try { await pool.end(); } catch {}
  process.exitCode = 1;
});
