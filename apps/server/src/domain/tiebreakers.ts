export type HeadToHeadStats = {
  teamId: string;
  teamGoal: number;
  teamGoalAgainst: number;
  teamPoints: number;
};

export type MatchPlayed = {
  homeTeamId: string;
  homeGoals: number;
  awayTeamId: string;
  awayGoals: number;
};

export type PointsConfig = {
  pointsWin: number;
  pointsLoss: number;
  pointsDraw: number;
};

export function buildMiniTable(
  matchesplayed: MatchPlayed[],
  tiedTeamIds: string[],
  pointsConfig: PointsConfig,
): Map<string, HeadToHeadStats> {
  const tied = new Set(tiedTeamIds);
  const table = new Map<string, HeadToHeadStats>();

  for (const teamId of tiedTeamIds) {
    table.set(teamId, {
      teamId,
      teamGoal: 0,
      teamGoalAgainst: 0,
      teamPoints: 0,
    });
  }

  for (const m of matchesplayed) {
    if (!tied.has(m.homeTeamId) || !tied.has(m.awayTeamId)) continue;

    const home = table.get(m.homeTeamId);
    const away = table.get(m.awayTeamId);

    if (!home || !away) continue;

    home.teamGoal += m.homeGoals;
    away.teamGoal += m.awayGoals;

    home.teamGoalAgainst += m.awayGoals;
    away.teamGoalAgainst += m.homeGoals;

    if (m.homeGoals > m.awayGoals) {
      home.teamPoints += pointsConfig.pointsWin;
      away.teamPoints += pointsConfig.pointsLoss;
    } else if (m.homeGoals < m.awayGoals) {
      away.teamPoints += pointsConfig.pointsWin;
      home.teamPoints += pointsConfig.pointsLoss;
    } else {
      home.teamPoints += pointsConfig.pointsDraw;
      away.teamPoints += pointsConfig.pointsDraw;
    }
  }

  return table;
}

export type SeasonWideStats = {
  teamGoalsScored: number;
  teamGoalsConceded: number;
};

export type Ordering = -1 | 0 | 1;

export function headToHeadGoalDifference(a: HeadToHeadStats, b: HeadToHeadStats): Ordering {
  const teamAdiff = a.teamGoal - a.teamGoalAgainst;
  const teamBdiff = b.teamGoal - b.teamGoalAgainst;

  if (teamAdiff > teamBdiff) return -1;
  if (teamAdiff < teamBdiff) return 1;

  return 0;
}

export function headToHeadPointsDifference(a: HeadToHeadStats, b: HeadToHeadStats): Ordering {
  if (a.teamPoints > b.teamPoints) {
    return -1;
  }
  if (a.teamPoints < b.teamPoints) {
    return 1;
  }
  return 0;
}

export function totalGoalDifference(a: SeasonWideStats, b: SeasonWideStats): Ordering {
  const teamAGoalDiff: number = a.teamGoalsScored - a.teamGoalsConceded;
  const teamBGoalDiff: number = b.teamGoalsScored - b.teamGoalsConceded;

  if (teamAGoalDiff > teamBGoalDiff) {
    return -1;
  }

  if (teamAGoalDiff < teamBGoalDiff) {
    return 1;
  }

  return 0;
}

export function totalGoalScored(a: SeasonWideStats, b: SeasonWideStats): Ordering {
  if (a.teamGoalsScored > b.teamGoalsScored) {
    return -1;
  }

  if (a.teamGoalsScored < b.teamGoalsScored) {
    return 1;
  }

  return 0;
}

export function sortTiedTeams(
  matchesplayed: MatchPlayed[],
  tiedTeamIds: string[],
  pointsConfig: PointsConfig,
): HeadToHeadStats[] {
  const miniTable = buildMiniTable(matchesplayed, tiedTeamIds, pointsConfig);

  const tiedRows = tiedTeamIds
    .map((teamId) => miniTable.get(teamId))
    .filter((row): row is HeadToHeadStats => row !== undefined);

  tiedRows.sort((a, b) => headToHeadPointsDifference(a, b) || headToHeadGoalDifference(a, b));

  return tiedRows;
}
