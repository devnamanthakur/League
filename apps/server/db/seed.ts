import { Client, type QueryResult } from "pg";
import { PRESET_TEAM, PRESET_COMPETITION } from "../../../packages/shared/src/constants.ts";
import type { TeamSeed, CompetitionSeed } from "../../../packages/shared/src/constants.ts";
import { config } from "../src/config.ts";

const connectionString = config.databaseUrl;

async function seedTeams(client: Client, teams: TeamSeed[]): Promise<QueryResult> {
  return client.query(
    `INSERT INTO team(name,attackRating,midfieldRating,defenseRating)
     SELECT * FROM unnest($1::text[],$2::int[],$3::int[],$4::int[])
     ON CONFLICT(name) DO NOTHING`,
    [
      teams.map((t) => t.name),
      teams.map((t) => t.attackRat),
      teams.map((t) => t.midfieldRat),
      teams.map((t) => t.defenseRat),
    ],
  );
}

async function seedCompetition(
  client: Client,
  competitions: CompetitionSeed[],
): Promise<QueryResult> {
  return client.query(
    `INSERT INTO competition(name,avatar)
     SELECT * FROM unnest($1::text[],$2::text[])
     ON CONFLICT(name) DO NOTHING`,
    [competitions.map((c) => c.name), competitions.map((c) => c.avatar)],
  );
}

async function main(): Promise<void> {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query(`BEGIN`);
    const teams = await seedTeams(client, PRESET_TEAM);
    const competitions = await seedCompetition(client, PRESET_COMPETITION);

    console.log(`Seeded ${teams.rowCount} team(s) and ${competitions.rowCount} competition(s).`);
    await client.query(`COMMIT`);
  } catch (error) {
    await client.query(`ROLLBACK`);
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exitCode = 1;
});
