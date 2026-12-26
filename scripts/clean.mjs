import { rm } from "node:fs/promises";
import { resolve } from "node:path";

const targets = process.argv.slice(2);

if (targets.length === 0) {
  console.error("Usage: node scripts/clean.mjs <path> [path...]");
  process.exit(1);
}

const cwd = process.cwd();

await Promise.all(
  targets.map((target) =>
    rm(resolve(cwd, target), { recursive: true, force: true }),
  ),
);
