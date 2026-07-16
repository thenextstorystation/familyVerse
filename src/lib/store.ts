import { promises as fs } from "fs";
import path from "path";
import { Pool } from "pg";
import type { Db } from "./types";
import { buildSeed } from "./seed";

/**
 * Data layer with two storage modes, switched on DATABASE_URL:
 *
 * "postgres" — DATABASE_URL is set (e.g. a Neon connection string); the whole
 *              app state is persisted as a single JSONB row in Postgres.
 *              The JSON file is never read or written in this mode.
 * "file"     — no DATABASE_URL; the zero-config local JSON demo store
 *              (self-seeding), exactly as before.
 *
 * Everything above this module (actions, pages, API routes) only talks to
 * readDb/mutateDb, so the mode switch is invisible to the rest of the app.
 * Phase 2 (relational Prisma schema) will replace the JSONB row later.
 */
export function storageMode(): "postgres" | "file" {
  return process.env.DATABASE_URL ? "postgres" : "file";
}

/** Backfill collections added after a snapshot was first seeded. */
function backfill(db: Db): Db {
  db.relRequests ??= [];
  db.invites ??= [];
  db.albums ??= buildSeed().albums;
  db.photos ??= buildSeed().photos;
  return db;
}

/* ── file mode (unchanged demo behavior) ─────────────────────────── */

const DB_PATH = path.join(process.cwd(), "data", "db.json");

async function ensureFileDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    return backfill(JSON.parse(raw) as Db);
  } catch {
    const seed = buildSeed();
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

async function mutateFileDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const db = await ensureFileDb();
  const result = await fn(db);
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  return result;
}

/* ── postgres mode (Neon or any wire-compatible Postgres) ────────── */

/**
 * Pool + schema promise live on globalThis so Next.js dev-server hot
 * reloads reuse one pool instead of leaking connections.
 */
type GlobalWithPg = typeof globalThis & {
  __familyversePgPool?: Pool;
  __familyversePgSchema?: Promise<void>;
};

function getPool(): Pool {
  const g = globalThis as GlobalWithPg;
  if (!g.__familyversePgPool) {
    g.__familyversePgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
  }
  return g.__familyversePgPool;
}

/**
 * Misconfiguration must be loud, never a silent fallback to file mode:
 * wrap driver errors with an actionable message and rethrow.
 */
function pgError(err: unknown): Error {
  const detail = err instanceof Error ? err.message : String(err);
  return new Error(
    "FamilyVerse: DATABASE_URL is set, so Postgres storage is active, but the " +
      `database call failed — ${detail}. Check the connection string (Neon ` +
      "strings need ?sslmode=require) or unset DATABASE_URL to use the local " +
      "JSON demo store.",
    { cause: err },
  );
}

const SCHEMA_SQL = `CREATE TABLE IF NOT EXISTS app_state (
  id integer PRIMARY KEY DEFAULT 1,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
)`;

function ensureSchema(): Promise<void> {
  const g = globalThis as GlobalWithPg;
  if (!g.__familyversePgSchema) {
    g.__familyversePgSchema = getPool()
      .query(SCHEMA_SQL)
      .then(() => undefined)
      .catch((err) => {
        g.__familyversePgSchema = undefined; // allow retry on next request
        throw pgError(err);
      });
  }
  return g.__familyversePgSchema;
}

async function ensurePgDb(): Promise<Db> {
  await ensureSchema();
  const pool = getPool();
  try {
    const res = await pool.query("SELECT data FROM app_state WHERE id = 1");
    if (res.rows.length > 0) return backfill(res.rows[0].data as Db);
    // First boot: seed the DATABASE (never the file).
    await pool.query(
      "INSERT INTO app_state (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING",
      [JSON.stringify(buildSeed())],
    );
    const seeded = await pool.query("SELECT data FROM app_state WHERE id = 1");
    return backfill(seeded.rows[0].data as Db);
  } catch (err) {
    throw pgError(err);
  }
}

async function mutatePgDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  await ensureSchema();
  let client;
  try {
    client = await getPool().connect();
  } catch (err) {
    throw pgError(err);
  }
  const rollback = () => client.query("ROLLBACK").catch(() => undefined);
  let db: Db;
  try {
    await client.query("BEGIN");
    let res = await client.query(
      "SELECT data FROM app_state WHERE id = 1 FOR UPDATE",
    );
    if (res.rows.length === 0) {
      await client.query(
        "INSERT INTO app_state (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING",
        [JSON.stringify(buildSeed())],
      );
      res = await client.query(
        "SELECT data FROM app_state WHERE id = 1 FOR UPDATE",
      );
    }
    db = backfill(res.rows[0].data as Db);
  } catch (err) {
    await rollback();
    client.release();
    throw pgError(err);
  }
  let result: T;
  try {
    // Domain errors from the mutation callback pass through unwrapped.
    result = await fn(db);
  } catch (err) {
    await rollback();
    client.release();
    throw err;
  }
  try {
    await client.query(
      "UPDATE app_state SET data = $1::jsonb, updated_at = now() WHERE id = 1",
      [JSON.stringify(db)],
    );
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await rollback();
    throw pgError(err);
  } finally {
    client.release();
  }
}

/* ── public seam (unchanged interface) ───────────────────────────── */

let lock: Promise<unknown> = Promise.resolve();

export async function readDb(): Promise<Db> {
  return storageMode() === "postgres" ? ensurePgDb() : ensureFileDb();
}

/**
 * Serialised read-modify-write so concurrent actions don't clobber each
 * other. In Postgres mode the row-level `SELECT ... FOR UPDATE` transaction
 * additionally guards against concurrent writers in other processes.
 */
export async function mutateDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = lock.then(() =>
    storageMode() === "postgres" ? mutatePgDb(fn) : mutateFileDb(fn),
  );
  lock = run.catch(() => undefined);
  return run;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
