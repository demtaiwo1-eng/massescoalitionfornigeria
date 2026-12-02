"use strict";

/**
 * Revoke existing sessions for the MCN Head Publisher and write an audit event.
 *
 * Run from the backend service environment:
 *   MCN_REVOKE_HEAD_PUBLISHER_SESSIONS=true \
 *   MCN_HEAD_PUBLISHER_EMAIL=molomokunle@gmail.com \
 *   node scripts/revoke-head-publisher-sessions.js
 *
 * Requires SUPABASE_DATABASE_URL (preferred) or DATABASE_URL.
 * Does not change passwords, create reset tokens, or modify advanced-reader PINs.
 */
const { Pool } = require("pg");

const PROJECT_REF = "wprgaglcaxwqtzqbqvwb";

async function main() {
  if (process.env.MCN_REVOKE_HEAD_PUBLISHER_SESSIONS !== "true") {
    throw new Error("Set MCN_REVOKE_HEAD_PUBLISHER_SESSIONS=true to confirm this operation.");
  }

  const email = String(process.env.MCN_HEAD_PUBLISHER_EMAIL || "").trim().toLowerCase();
  if (email !== "molomokunle@gmail.com") {
    throw new Error("The Head Publisher email confirmation is missing or does not match.");
  }

  const connectionString = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Missing database connection variable.");

  const parsed = new URL(connectionString);
  const host = parsed.hostname.toLowerCase();
  const username = decodeURIComponent(parsed.username || "");
  const validHost = host === `db.${PROJECT_REF}.supabase.co`;
  const validPooler = host.endsWith(".pooler.supabase.com") && username.includes(PROJECT_REF);
  if (!validHost && !validPooler) {
    throw new Error("Database URL is not for the verified MCN production Supabase project.");
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 1,
    connectionTimeoutMillis: 12000,
    statement_timeout: 20000
  });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(734921110)");

    const account = await client.query(
      `SELECT id, email, role, is_active, registration_status
         FROM public.newsroom_users
        WHERE lower(email::text) = $1
        FOR UPDATE`,
      [email]
    );

    if (account.rowCount !== 1) throw new Error("Expected exactly one Head Publisher account.");
    const user = account.rows[0];
    if (user.role !== "publisher" || user.is_active !== true || user.registration_status !== "approved") {
      throw new Error("Head Publisher account is not active, approved, and assigned the publisher role.");
    }

    const revoked = await client.query(
      `UPDATE public.newsroom_sessions
          SET revoked_at = COALESCE(revoked_at, now())
        WHERE user_id = $1::uuid AND revoked_at IS NULL
        RETURNING id`,
      [String(user.id)]
    );

    await client.query(
      `INSERT INTO public.audit_log(actor_id, action, entity_type, entity_id, details)
       VALUES($1::uuid, 'head_publisher_sessions_revoked', 'user', $1::uuid, $2::jsonb)`,
      [String(user.id), JSON.stringify({
        email: user.email,
        sessionsRevoked: revoked.rowCount,
        reason: "Head Publisher access recovery; existing sessions invalidated"
      })]
    );

    await client.query("COMMIT");
    console.log(JSON.stringify({
      ok: true,
      account: user.email,
      role: user.role,
      sessionsRevoked: revoked.rowCount,
      auditRecorded: true,
      loginRequiresPin: false,
      passwordChanged: false
    }));
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(error => {
  console.error("Head Publisher session revocation failed:", error.message);
  process.exitCode = 1;
});
