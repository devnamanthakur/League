import { readFile, readdir } from "node:fs/promises";
import { Client } from "pg";
import { config } from "../src/config.ts";

const connectionString = config.databaseUrl;

const migrationsDir = new URL("./migrations/", import.meta.url);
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
  const { rows } = await client.query<{ filename: string }>(`SELECT filename FROM ${LEDGER}`);
  return new Set(rows.map((r) => r.filename));
}

async function migrationFiles(): Promise<string[]> {
  const entries = await readdir(migrationsDir);
  return entries.filter((name) => name.endsWith(".sql")).sort();
}

async function applyOne(client: Client, file: string): Promise<void> {
  const sql = await readFile(new URL(file, migrationsDir), "utf8");

  await client.query("BEGIN");
  try {
    await client.query(sql);

    await client.query(`INSERT INTO ${LEDGER} (filename) VALUES ($1)`, [file]);

    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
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
      return;
    }

    for (const file of pending) {
      console.log(`Applying ${file} ...`);
      await applyOne(client, file);
      console.log(`  ✓ ${file}`);
    }
    console.log(`Done. Applied ${pending.length} migration(s).`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exitCode = 1; // non-zero so the CLI/CI reports failure
});
