import { config as loadEnv } from "dotenv";

// Load apps/server/.env by an absolute path anchored to THIS file, so it works
// no matter which directory the process is launched from. The default
// "dotenv/config" resolves against process.cwd(), which silently misses the
// file when scripts are run from the repo root. quiet keeps CI (no .env) silent.
loadEnv({ path: new URL("../.env", import.meta.url), quiet: true });

/**
 * Reads a required environment variable.
 * Throws at startup if it is missing or empty so misconfiguration
 * fails fast instead of surfacing as a vague runtime error later.
 */
function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Copy apps/server/.env.example to apps/server/.env and fill it in ` +
        `(cp apps/server/.env.example apps/server/.env), ` +
        `or export ${name} in your shell.`,
    );
  }
  return value;
}

/** Reads an optional environment variable, falling back when unset or empty. */
function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value === undefined || value.trim() === "" ? fallback : value;
}

/** Parses and validates a TCP port number. */
function toPort(value: string): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: "${value}" (expected an integer 1-65535)`);
  }
  return port;
}

export const config = {
  env: optional("NODE_ENV", "development"),
  port: toPort(optional("PORT", "8000")),
  databaseUrl: required("DATABASE_URL"),
  sessionSecret: required("SESSION_SECRET"),
} as const;

export type Config = typeof config;
