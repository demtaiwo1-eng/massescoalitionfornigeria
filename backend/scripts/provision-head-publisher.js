"use strict";

/**
 * One-time production Head Publisher provisioning.
 *
 * Executed only by the manually dispatched GitHub Actions workflow.
 * Required GitHub Actions secrets:
 *   SUPABASE_DATABASE_URL
 *   HEAD_PUBLISHER_PASSWORD
 *
 * The database URL is checked against the MCN production Supabase project.
 * Passwords are bcrypt-hashed and never printed or written to the repository.
 */

const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const TARGET_EMAIL = "molomokunle@gmail.com";
const FULL_NAME = "Head Publisher";
const EXPECTED_PROJECT_REF = "wprgaglcaxwqtzqbqvwb";

function verifyDatabaseUrl(value) {
  if (!value) throw new Error("Missing SUPABASE_DATABASE_URL GitHub Actions secret.");
  let url;
  try { url = new URL(value); } catch { throw new Error("SUPABASE_DATABASE_URL is invalid."); }
  const host = url.hostname.toLowerCase();
  const username = decodeURIComponent(url.username || "");
  const valid =
    host === `db.${EXPECTED_PROJECT_REF}.supabase.co` ||
    (host.endsWith(".pooler.supabase.com") && username.includes(EXPECTED_PROJECT_REF));
  if (!valid) throw new Error("Refusing to modify a database outside the configured MCN production Supabase project.");
}

async function main() {
  const connectionString = process.env.SUPABASE_DATABASE_URL;
  const password = process.env.HEAD_PUBLISHER_PASSWORD;
  verifyDatabaseUrl(connectionString);
  if (typeof password !== "string" || password.length < 14 || password.length > 200) {
    throw new Error("HEAD_PUBLISHER_PASSWORD must be 14–200 characters.");
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 1,
    connectionTimeoutMillis: 10000,
    statement_timeout: 15000
  });
  const client = await pool.connect();
  let open = false;

  try {
    const identity = await client.query("SELECT current_database() AS name");
    if (identity.rows[0]?.name !== "postgres") {
      throw new Error("Unexpected database name; expected the Supabase production database.");
    }

    const schema = await client.query(`
      SELECT
        to_regclass('public.newsroom_users') IS NOT NULL AS users,
        to_regclass('public.newsroom_sessions') IS NOT NULL AS sessions,
        to_regclass('public.publisher_login_otps') IS NOT NULL AS otps,
        to_regclass('public.publisher_setup_tokens') IS NOT NULL AS setup_tokens,
        to_regclass('public.audit_log') IS NOT NULL AS audit
    `);
    const s = schema.rows[0];
    if (!s.users || !s.sessions || !s.otps || !s.setup_tokens || !s.audit) {
      throw new Error("Required newsroom tables are missing; no account was changed.");
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await client.query("BEGIN");
    open = true;
    await client.query("SELECT pg_advisory_xact_lock(734921115)");

    const existingTarget = await client.query(
      "SELECT id FROM public.newsroom_users WHERE lower(email)=lower($1) FOR UPDATE",
      [TARGET_EMAIL]
    );
    const currentPublishers = await client.query(
      "SELECT id FROM public.newsroom_users WHERE role='publisher' AND id<>$1 FOR UPDATE",
      [existingTarget.rows[0]?.id || "00000000-0000-0000-0000-000000000000"]
    );

    // Transfer the single Head Publisher role without requiring approval from
    // the former publisher. Their account remains a managing editor.
    await client.query(
      "UPDATE public.newsroom_users SET role='managing_editor', updated_at=now() WHERE role='publisher' AND lower(email)<>lower($1)",
      [TARGET_EMAIL]
    );

    let user;
    if (existingTarget.rowCount) {
      const updated = await client.query(
        `UPDATE public.newsroom_users
         SET full_name=$2, password_hash=$3, role='publisher',
             is_active=true, registration_status='approved', updated_at=now()
         WHERE id=$1
         RETURNING id,email,role,is_active,registration_status`,
        [existingTarget.rows[0].id, FULL_NAME, passwordHash]
      );
      user = updated.rows[0];
    } else {
      const created = await client.query(
        `INSERT INTO public.newsroom_users
          (email,full_name,password_hash,role,is_active,registration_status)
         VALUES ($1,$2,$3,'publisher',true,'approved')
         RETURNING id,email,role,is_active,registration_status`,
        [TARGET_EMAIL, FULL_NAME, passwordHash]
      );
      user = created.rows[0];
    }

    // Revoke old publisher sessions and consume pending activation/setup codes.
    const formerIds = currentPublishers.rows.map(row => row.id);
    if (formerIds.length) {
      await client.query(
        "UPDATE public.newsroom_sessions SET revoked_at=now() WHERE user_id=ANY($1::uuid[]) AND revoked_at IS NULL",
        [formerIds]
      );
      await client.query(
        "UPDATE public.publisher_login_otps SET used_at=COALESCE(used_at,now()) WHERE user_id=ANY($1::uuid[]) AND used_at IS NULL",
        [formerIds]
      );
      await client.query(
        "UPDATE public.publisher_setup_tokens SET used_at=COALESCE(used_at,now()) WHERE user_id=ANY($1::uuid[]) AND used_at IS NULL",
        [formerIds]
      );
    }

    await client.query(
      "UPDATE public.publisher_login_otps SET used_at=COALESCE(used_at,now()) WHERE user_id=$1 AND used_at IS NULL",
      [user.id]
    );
    await client.query(
      "UPDATE public.publisher_setup_tokens SET used_at=COALESCE(used_at,now()) WHERE user_id=$1 AND used_at IS NULL",
      [user.id]
    );
    await client.query(
      "INSERT INTO public.audit_log(actor_id,action,entity_type,entity_id,details) VALUES($1,'head_publisher_provisioned','user',$1::text,$2)",
      [user.id, JSON.stringify({ email: TARGET_EMAIL, method: "authorized_github_actions_provisioning" })]
    );

    const verify = await client.query(
      "SELECT email,role,is_active,registration_status FROM public.newsroom_users WHERE id=$1",
      [user.id]
    );
    if (
      verify.rowCount !== 1 ||
      verify.rows[0].email !== TARGET_EMAIL ||
      verify.rows[0].role !== "publisher" ||
      verify.rows[0].is_active !== true ||
      verify.rows[0].registration_status !== "approved"
    ) {
      throw new Error("Post-write account verification failed; transaction rolled back.");
    }

    await client.query("COMMIT");
    open = false;
    console.log("Head Publisher account provisioned and verified:", JSON.stringify(verify.rows[0]));
  } catch (error) {
    if (open) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(error => {
  console.error("Head Publisher provisioning failed:", error.message);
  process.exitCode = 1;
});
