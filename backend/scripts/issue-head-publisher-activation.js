"use strict";

// Run once from a trusted terminal after the newsroom API deployment:
// DATABASE_URL="..." MCN_PUBLISHER_TARGET_EMAIL="molomokunle@gmail.com" node backend/scripts/issue-head-publisher-activation.js
// The raw code is printed once; only its SHA-256 hash is stored in PostgreSQL.

const { Pool } = require("pg");
const { randomInt, createHash } = require("node:crypto");

const databaseUrl = process.env.DATABASE_URL;
const targetEmail = String(process.env.MCN_PUBLISHER_TARGET_EMAIL || "").trim().toLowerCase();

if (!databaseUrl) throw new Error("DATABASE_URL is required.");
if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(targetEmail)) {
  throw new Error("MCN_PUBLISHER_TARGET_EMAIL must be a valid email address.");
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
  max: 1,
  connectionTimeoutMillis: 10000
});

const hash = value => createHash("sha256").update(value).digest("hex");

async function main() {
  const client = await pool.connect();
  const code = String(randomInt(0, 1000000)).padStart(6, "0");

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(734921109)");
    await client.query(`
      CREATE TABLE IF NOT EXISTS publisher_login_otps (
        id BIGSERIAL PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES newsroom_users(id) ON DELETE CASCADE,
        email TEXT NOT NULL,
        otp_hash TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        used_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query("CREATE INDEX IF NOT EXISTS publisher_login_otps_user_created_idx ON publisher_login_otps(user_id, created_at DESC)");

    const publishers = await client.query(
      "SELECT id FROM newsroom_users WHERE role='publisher' AND is_active=true AND registration_status='approved' ORDER BY created_at ASC LIMIT 2 FOR UPDATE"
    );
    if (publishers.rowCount !== 1) {
      throw new Error("Expected exactly one active, approved Head Publisher account; no code was issued.");
    }

    const conflict = await client.query(
      "SELECT 1 FROM newsroom_users WHERE email=$1 AND id<>$2 LIMIT 1",
      [targetEmail, publishers.rows[0].id]
    );
    if (conflict.rowCount) {
      throw new Error("The target Head Publisher email belongs to another account; no code was issued.");
    }

    await client.query(
      "UPDATE publisher_login_otps SET used_at=COALESCE(used_at,now()) WHERE user_id=$1 AND used_at IS NULL",
      [publishers.rows[0].id]
    );
    await client.query(
      "INSERT INTO publisher_login_otps(user_id,email,otp_hash,expires_at) VALUES($1,$2,$3,now()+interval '10 minutes')",
      [publishers.rows[0].id, targetEmail, hash(code)]
    );
    await client.query("COMMIT");

    process.stdout.write("Head Publisher activation code (valid 10 minutes, one use): " + code + "\\n");
    process.stdout.write("Give this code directly to the Editor-in-Chief. Do not post it publicly.\\n");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(error => {
  console.error("Activation code was not issued:", error.message);
  process.exitCode = 1;
});
