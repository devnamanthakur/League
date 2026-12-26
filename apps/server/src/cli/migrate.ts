import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { config } from "../config.ts";

// The job: run the .sql files one by one, in order, and keep a ledger of what ran.
// config.ts already validates DATABASE_URL and throws a clear error if it's missing.
const connectionString = config.databaseUrl;
// Anchor the folder to THIS file, not the shell's cwd. Both src/cli/migrate.ts
// (dev) and dist/cli/migrate.js (build) resolve to apps/server/db/migrations.
const migrationsDir = new URL("../../db/migrations/", import.meta.url);
const LEDGER = "app_migrations";

async function ensureLedger(client: Client): Promise<void> {
  await client.query(
    `CREATE TABLE IF NOT EXISTS ${LEDGER} (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`,
  );
}

async function alreadyApplied(client: Client): Promise<Set<string>> {
  const { rows } = await client.query<{ filename: string }>(
    `SELECT filename FROM ${LEDGER}`,
  );
  return new Set(rows.map((r) => r.filename));
}

async function migrationFiles(): Promise<string[]> {
  const entries = await readdir(migrationsDir);
  return entries
    .filter((name) => name.endsWith(".sql")) // keep only .sql files
    .sort(); // lexicographic: correct because names are zero-padded (001, 002, ...)
}

async function applyOne(client: Client, file: string): Promise<void> {
  const sql = await readFile(new URL(file, migrationsDir), "utf8");

  await client.query("BEGIN");
  try {
    // No params => simple-query protocol => every ;-separated statement runs in order.
    await client.query(sql);

    // Same transaction as the SQL above: either both land or neither does.
    await client.query(`INSERT INTO ${LEDGER} (filename) VALUES ($1)`, [file]);

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e; // rethrow the ORIGINAL error so the failure is debuggable
  }
}

async function main(): Promise<void> {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await ensureLedger(client);

    const files = await migrationFiles();
    const applied = await alreadyApplied(client);
    const pending = files.filter((f) => !applied.has(f));

    if (pending.length === 0) {
      console.log("Nothing to apply - database is up to date.");
      return; // inside try, so finally still closes the client
    }

    for (const file of pending) {
      console.log(`Applying ${file} ...`);
      await applyOne(client, file); // one transaction per file
      console.log(`  ✓ ${file}`);
    }
    console.log(`Done. Applied ${pending.length} migration(s).`);
  } finally {
    await client.end(); // ALWAYS close, even if something threw
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exitCode = 1; // non-zero so the CLI/CI reports failure
});
