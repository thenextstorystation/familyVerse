import { promises as fs } from "fs";
import path from "path";
import type { Db } from "./types";
import { buildSeed } from "./seed";

/**
 * Local JSON-file data layer for the demo build.
 * Swap seam: replace these two functions with Prisma/Postgres calls —
 * everything above (actions, pages) only talks to readDb/mutateDb.
 */
const DB_PATH = path.join(process.cwd(), "data", "db.json");

let lock: Promise<unknown> = Promise.resolve();

async function ensureDb(): Promise<Db> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const db = JSON.parse(raw) as Db;
    // backfill collections added after the file was first seeded
    db.relRequests ??= [];
    db.invites ??= [];
    db.albums ??= buildSeed().albums;
    db.photos ??= buildSeed().photos;
    return db;
  } catch {
    const seed = buildSeed();
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

export async function readDb(): Promise<Db> {
  return ensureDb();
}

/** Serialised read-modify-write so concurrent actions don't clobber each other. */
export async function mutateDb<T>(fn: (db: Db) => T | Promise<T>): Promise<T> {
  const run = lock.then(async () => {
    const db = await ensureDb();
    const result = await fn(db);
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
    return result;
  });
  lock = run.catch(() => undefined);
  return run;
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
