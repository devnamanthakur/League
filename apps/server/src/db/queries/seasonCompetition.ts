import type { SeasonCompetition, Tiebreaker } from "@league/shared";
import { pool, type Db } from "../pool.ts";

export type RawSeasonCompetitionRow = {
  seasoncompetitionid: string;
  seasonid: string;
  competitionid: string;
  pointswin: number;
  pointsloss: number;
  pointsdraw: number;
  tiebreakers: Tiebreaker[] | string;
};

// node-postgres has no parser for the custom enum array type
// `tiebreakers_rule[]`, so it arrives as a raw Postgres array literal
// ("{a,b,c}") rather than a JS array. Parse both shapes.
function normalizeTiebreakers(value: unknown): Tiebreaker[] {
  if (Array.isArray(value)) {
    return value as Tiebreaker[];
  }
  if (typeof value !== "string") {
    return [];
  }
  const body = value.trim().replace(/^\{/, "").replace(/\}$/, "");
  if (body === "") {
    return [];
  }
  return body
    .split(",")
    .map((part) => part.trim().replace(/^"|"$/g, ""))
    .filter((part) => part.length > 0) as Tiebreaker[];
}

function normalizeSeasonCompetitionRow(
  row: RawSeasonCompetitionRow,
): SeasonCompetition {
  return {
    seasonCompetitionId: row.seasoncompetitionid,
    seasonId: row.seasonid,
    competitionId: row.competitionid,
    pointsWin: row.pointswin,
    pointsLoss: row.pointsloss,
    pointsDraw: row.pointsdraw,
    tiebreakers: normalizeTiebreakers(row.tiebreakers),
  };
}

export async function insertSeasonCompetition(
  seasonId: string,
  competitionId: string,
  pointsWin: number,
  pointsLoss: number,
  pointsDraw: number,
  tiebreakers: readonly Tiebreaker[],
  db: Db = pool,
): Promise<SeasonCompetition> {
  const { rows } = await db.query(
    `INSERT INTO seasonCompetition(seasonId,competitionId,pointsWin,pointsLoss,pointsDraw,tieBreakers)
        VALUES($1,$2,$3,$4,$5,$6::tiebreakers_rule[])
        RETURNING seasonCompetitionId,seasonId,competitionId,pointsWin,pointsLoss,pointsDraw,tiebreakers`,
    [seasonId, competitionId, pointsWin, pointsLoss, pointsDraw, tiebreakers],
  );

  const raw = rows[0] as RawSeasonCompetitionRow | undefined;

  if (!raw) {
    throw new Error("insertSeasonCompetition: Didnt return any rows");
  }

  return normalizeSeasonCompetitionRow(raw);
}

export async function findSeasonCompetition(
  seasonId: string,
  competitionId: string,
  db: Db = pool,
): Promise<SeasonCompetition | null> {
  const { rows } = await db.query(
    `SELECT seasonCompetitionId,seasonId,competitionId,pointsWin,pointsLoss,pointsDraw,tiebreakers
        FROM seasonCompetition
        WHERE seasonId=$1 AND competitionId=$2`,
    [seasonId, competitionId],
  );

  const raw = rows[0] as RawSeasonCompetitionRow | undefined;
  return raw ? normalizeSeasonCompetitionRow(raw) : null;
}

export async function findSeasonCompetitionById(
  seasonCompetitionId: string,
  db: Db = pool,
): Promise<SeasonCompetition | null> {
  const { rows } = await db.query(
    `SELECT seasonCompetitionId,seasonId,competitionId,pointsWin,pointsLoss,pointsDraw,tieBreakers
        FROM seasonCompetition WHERE seasonCompetitionId=$1`,
    [seasonCompetitionId],
  );

  const raw = rows[0] as RawSeasonCompetitionRow;

  return raw ? normalizeSeasonCompetitionRow(raw) : null;
}
