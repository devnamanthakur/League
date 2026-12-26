import type { StandingRow } from "@league/shared";
import { LeagueTable, type LeagueColumn } from "./LeagueTable";

const columns: readonly LeagueColumn<StandingRow>[] = [
  {
    id: "position",
    header: "Pos",
    cell: (row) => row.position,
    align: "end",
    headerClassName: "w-16",
  },
  {
    id: "team",
    header: "Team",
    cell: (row) => row.teamName,
  },
  { id: "won", header: "W", cell: (row) => row.won, align: "end" },
  { id: "draw", header: "D", cell: (row) => row.draw, align: "end" },
  { id: "loss", header: "L", cell: (row) => row.loss, align: "end" },
  {
    id: "points",
    header: "Pts",
    cell: (row) => row.pointsScored,
    align: "end",
    cellClassName: "font-semibold",
  },
];

interface StandingsTableProps {
  standings: readonly StandingRow[];
  caption?: string;
}

export function StandingsTable({ standings, caption }: StandingsTableProps) {
  // Rows arrive in position order from the server (standings are computed
  // on read from results entered so far) — render them as-is.
  return (
    <LeagueTable
      caption={caption ?? "Standings"}
      columns={columns}
      rows={standings}
      getRowKey={(row) => row.teamId}
      rowHeaderColumnId="team"
    />
  );
}
