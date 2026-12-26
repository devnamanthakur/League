import { Client, type QueryResult } from "pg";
import {
  PRESET_TEAM,
  PRESET_COMPETITION,
  type TeamSeed,
  type CompetitionSeed,
} from "@league/shared";
import { config } from "../config.ts";

const connectionString = config.databaseUrl;

// Each seeder returns the QueryResult. That is the real outcome signal: the
// value is only meaningful because the function actually returns one.
async function seedTeams(
  client: Client,
  teams: TeamSeed[],
): Promise<QueryResult> {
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

    console.log(
      `Seeded ${teams.rowCount} team(s) and ${competitions.rowCount} competition(s).`,
    );
    await client.query(`COMMIT`);
  } catch (error) {
    await client.query(`ROLLBACK`); // rolling back if the transaction fails
    throw error; // rethrow the original error so the real cause is not lost
  } finally {
    await client.end(); // closing the client
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exitCode = 1; // exiting the code
});
