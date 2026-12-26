<script setup lang="ts">
import type { StandingRow } from "@league/shared";
import LeagueTable from "./LeagueTable.vue";
import {
  tableCellClass,
  tableHeadCellClass,
  tableHeadRowClass,
  tableRowClass,
} from "./tableClasses";

defineProps<{ standings: readonly StandingRow[]; caption?: string }>();

function formatGoalDifference(goalDifference: number): string {
  return goalDifference > 0 ? `+${goalDifference}` : String(goalDifference);
}
</script>

<template>
  <LeagueTable :caption="caption ?? 'Standings'">
    <thead>
      <tr :class="tableHeadRowClass">
        <th scope="col" :class="[tableHeadCellClass, 'w-16 text-right']">Pos</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-left']">Team</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">P</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">W</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">D</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">L</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">GF</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">GA</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">GD</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">Pts</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in standings" :key="row.teamId" :class="tableRowClass">
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.position }}
        </td>
        <th scope="row" :class="[tableCellClass, 'text-left font-normal']">
          {{ row.teamName }}
        </th>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.gamesPlayed }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.won }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.draw }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.loss }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.goalsScored }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ row.goalsConceded }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ formatGoalDifference(row.goalDifference) }}
        </td>
        <td :class="[tableCellClass, 'text-right tabular-nums font-semibold']">
          {{ row.pointsScored }}
        </td>
      </tr>
    </tbody>
  </LeagueTable>
</template>
