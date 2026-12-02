"use strict";

/**
 * Safely verify the intended MCN Supabase database and issue one Head Publisher code.
 *
 * Run from backend/ in a trusted Render Shell:
 *   SUPABASE_DATABASE_URL="$DATABASE_URL" MCN_PUBLISHER_TARGET_EMAIL="molomokunle@gmail.com" npm run issue:head-publisher
 *
 * IMPORTANT:
 * - SUPABASE_DATABASE_URL must be the connection string for MCN Production
 *   (project ref wprgaglcaxwqtzqbqvwb), not the old Neon database.
 * - This script never prints the connection string or stores the plaintext OTP.
 * - The code is printed once, expires in 10 minutes and is single-use.
 */

const { Pool } = require("pg");
const { randomInt, createHash } = require("node:crypto");

const databaseUrl = process.env.SUPABASE_DATABASE_URL;
const targetEmail = String(process.env.MCN_PUBLISHER_TARGET_EMAIL || "").trim().toLowerCase();
const expectedProjectRef = "wprgaglcaxwqtzqbqvwb";

if (!databaseUrl) {
  throw new Error("SUPABASE_DATABASE_URL is required. Do not run this against an unverified DATABASE_URL.");
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
  throw new Error("MCN_PUBLISHER_TARGET_EMAIL must be a valid email address.");
}

let parsed;
try {
  parsed = new URL(databaseUrl);
} catch {
  throw new Error("SUPABASE_DATABASE_URL is not a valid PostgreSQL connection URL.");
}
const host = parsed.hostname.toLowerCase();
const username = decodeURIComponent(parsed.username || "");
const identifiesProject =
  host === `db.${expectedProjectRef}.supabase.co` ||
  (host.endsWith(".pooler.supabase.com") && username.includes(expectedProjectRef));
if (!identifiesProject) {
  throw new Error("Database host does not identify the expected MCN Production Supabase project. No code was issued.");
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
  max: 1,
  connectionTimeoutMillis: 10000,
  statement_timeout: 10000
});
const sha256 = value => createHash("sha256").update(value).digest("hex");

async function main() {
  const client = await pool.connect();
  let transactionOpen = false;
  try {
    const identity = await client.query("SELECT current_database() AS database_name");
    if (identity.rows[0]?.database_name !== "postgres") {
      throw new Error("Unexpected database name. Expected Supabase database 'postgres'; no code was issued.");
    }

    const schema = await client.query(`
      SELECT
        to_regclass('public.newsroom_users') IS NOT NULL AS users_table,
        to_regclass('public.publisher_login_otps') IS NOT NULL AS otp_table,
        to_regclass('public.newsroom_sessions') IS NOT NULL AS sessions_table,
        to_regclass('public.publisher_setup_tokens') IS NOT NULL AS setup_tokens_table,
        to_regclass('public.audit_log') IS NOT NULL AS audit_table
    `);
    const s = schema.rows[0];
    if (!s.users_table || !s.otp_table || !s.sessions_table || !s.setup_tokens_table || !s.audit_table) {
      throw new Error("The Supabase newsroom schema is incomplete. Apply the newsroom migrations first; no code was issued.");
    }

    await client.query("BEGIN");
    transactionOpen = true;
    await client.query("SELECT pg_advisory_xact_lock(734921109)");

    const publishers = await client.query(
      "SELECT id,email FROM public.newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved' ORDER BY created_at ASC LIMIT 2 FOR UPDATE"
    );
    if (publishers.rowCount !== 1) {
      throw new Error("Expected exactly one active, approved Publisher account; no code was issued.");
    }
    const publisher = publishers.rows[0];

    const collision = await client.query(
      "SELECT 1 FROM public.newsroom_users WHERE lower(email)=lower($1) AND id<>$2 LIMIT 1",
      [targetEmail, publisher.id]
    );
    if (collision.rowCount) {
      throw new Error("The target Editor-in-Chief email is already assigned to another account; no code was issued.");
    }

    const otp = String(randomInt(100000, 1000000));
    await client.query(
      "UPDATE public.publisher_login_otps SET used_at=COALESCE(used_at,now()) WHERE user_id=$1 AND used_at IS NULL",
      [publisher.id]
    );
    await client.query(
      "INSERT INTO public.publisher_login_otps(user_id,email,otp_hash,expires_at) VALUES($1,$2,$3,now()+interval '10 minutes')",
      [publisher.id, targetEmail, sha256(otp)]
    );
    await client.query(
      "INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES($1,'publisher_activation_code_issued','user',$1::text,$2)",
      [publisher.id, JSON.stringify({ targetEmail, expiresInMinutes: 10, delivery: "manual_secure_handoff" })]
    );
    await client.query("COMMIT");
    transactionOpen = false;

    process.stdout.write("\nMCN Head Publisher activation code: " + otp + "\n");
    process.stdout.write("Target: " + targetEmail + "\n");
    process.stdout.write("Expires in 10 minutes. Single use. Share privately with the Editor-in-Chief.\n\n");
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(async error => {
  console.error("Activation code NOT issued:", error.message);
  try { await pool.end(); } catch {}
  process.exitCode = 1;
});
