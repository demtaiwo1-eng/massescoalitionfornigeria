"use strict";

/**
 * Guarded one-time Head Publisher transfer for MCN production.
 * A failed transfer is logged but never prevents the newsroom API from starting.
 * Credentials and database URLs are never printed.
 */
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

async function transfer() {
  if (process.env.MCN_TRANSFER_PUBLISHER_ON_START !== "true") return;

  const databaseUrl = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
  const targetEmail = String(process.env.MCN_PUBLISHER_TARGET_EMAIL || "").trim().toLowerCase();
  const targetPassword = process.env.MCN_PUBLISHER_TARGET_PASSWORD || "";
  const projectRef = "wprgaglcaxwqtzqbqvwb";

  if (!databaseUrl) throw new Error("Missing Supabase database connection variable.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) throw new Error("Target email is invalid.");
  if (targetPassword.length < 14 || targetPassword.length > 200) throw new Error("Target password length is invalid.");

  let parsed;
  try { parsed = new URL(databaseUrl); } catch { throw new Error("Database connection URL is invalid."); }
  const host = parsed.hostname.toLowerCase();
  const username = decodeURIComponent(parsed.username || "");
  const verifiedHost = host === `db.${projectRef}.supabase.co`;
  const verifiedPooler = host.endsWith(".pooler.supabase.com") && username.includes(projectRef);
  if (!verifiedHost && !verifiedPooler) throw new Error("Database URL is not the verified MCN production project.");

  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
    max: 1,
    connectionTimeoutMillis: 12000,
    statement_timeout: 20000
  });

  try {
    const client = await pool.connect();
    let inTransaction = false;
    try {
      const db = await client.query("SELECT current_database() AS name");
      if (db.rows[0]?.name !== "postgres") throw new Error("Unexpected database; transfer aborted.");

      await client.query("BEGIN");
      inTransaction = true;
      await client.query("SELECT pg_advisory_xact_lock(734921109)");

      const target = await client.query(
        "SELECT id,role,is_active,registration_status FROM public.newsroom_users WHERE lower(email::text)=lower($1::text) FOR UPDATE",
        [targetEmail]
      );

      if (target.rowCount) {
        const row = target.rows[0];
        const count = await client.query(
          "SELECT count(*)::int AS count FROM public.newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved'"
        );
        if (row.role === "publisher" && row.is_active && row.registration_status === "approved" && count.rows[0].count === 1) {
          if (process.env.MCN_RESET_HEAD_PUBLISHER_PASSWORD_ON_START === "true") {
            const passwordHash = await bcrypt.hash(targetPassword, 12);
            await client.query(
              "UPDATE public.newsroom_users SET password_hash=$2::text,updated_at=now() WHERE id=$1::uuid",
              [String(row.id), String(passwordHash)]
            );
            await client.query(
              "UPDATE public.newsroom_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1::uuid AND revoked_at IS NULL",
              [String(row.id)]
            );
            await client.query(
              "INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES($1::uuid,$2::text,$3::text,$4::uuid,$5::jsonb)",
              [String(row.id), "head_publisher_password_reset", "user", String(row.id), JSON.stringify({ sessionsRevoked: true })]
            );
            await client.query("COMMIT");
            inTransaction = false;
            console.log("MCN Head Publisher password reset completed.");
          } else {
            await client.query("COMMIT");
            inTransaction = false;
            console.log("MCN Head Publisher identity already transferred; no changes needed.");
          }
          return;
        }
        throw new Error("Target email already belongs to another or inactive account.");
      }

      const publishers = await client.query(
        "SELECT id,email FROM public.newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved' ORDER BY created_at ASC LIMIT 2 FOR UPDATE"
      );
      if (publishers.rowCount !== 1) throw new Error("Expected exactly one active approved Publisher account.");

      const publisher = publishers.rows[0];
      const passwordHash = await bcrypt.hash(targetPassword, 12);

      await client.query(
        "UPDATE public.newsroom_users SET email=$2::text,full_name=$3::text,password_hash=$4::text,role=$5::public.newsroom_role,is_active=$6::boolean,registration_status=$7::text,updated_at=now() WHERE id=$1::uuid",
        [String(publisher.id), String(targetEmail), 'Head Publisher', String(passwordHash), 'publisher', true, 'approved']
      );
      await client.query(
        "UPDATE public.newsroom_sessions SET revoked_at=COALESCE(revoked_at,now()) WHERE user_id=$1::uuid AND revoked_at IS NULL",
        [String(publisher.id)]
      );
      await client.query(
        "INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES($1::uuid,$2::text,$3::text,$4::uuid,$5::jsonb)",
        [String(publisher.id), 'publisher_identity_transferred', 'user', String(publisher.id), JSON.stringify({ targetEmail, previousEmailChanged: true, sessionsRevoked: true })]
      );

      await client.query("COMMIT");
      inTransaction = false;
      console.log("MCN Head Publisher identity transfer completed.");
    } catch (error) {
      if (inTransaction) await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

transfer().catch(error => {
  console.error("MCN publisher transfer skipped; API startup will continue:", error.message, error.code ? `(${error.code})` : "");
  process.exitCode = 0;
});
