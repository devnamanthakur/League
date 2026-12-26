import type { FixtureWithResult } from "@league/shared";
import { LeagueTable, type LeagueColumn } from "./LeagueTable";

const columns: readonly LeagueColumn<FixtureWithResult>[] = [
  {
    id: "matchDay",
    header: "Matchday",
    cell: (fixture) => fixture.matchDay,
    align: "end",
    headerClassName: "w-28",
  },
  {
    id: "homeTeam",
    header: "Home team",
    cell: (fixture) => fixture.homeTeamName,
  },
  {
    id: "awayTeam",
    header: "Away team",
    cell: (fixture) => fixture.awayTeamName,
  },
  {
    id: "score",
    header: "Score",
    cell: (fixture) =>
      fixture.result
        ? `${fixture.result.homeGoals} – ${fixture.result.awayGoals}`
        : "—",
    align: "end",
  },
];

interface FixturesTableProps {
  fixtures: readonly FixtureWithResult[];
}

export function FixturesTable({ fixtures }: FixturesTableProps) {
  // Stable sort: keeps the server order within each matchday.
  const rows = [...fixtures].sort((a, b) => a.matchDay - b.matchDay);

  return (
    <LeagueTable
      caption="Fixtures"
      columns={columns}
      rows={rows}
      getRowKey={(fixture) => fixture.fixtureId}
    />
  );
}
