<script setup lang="ts">
import type { FixtureWithResult } from "@league/shared";
import { computed } from "vue";
import LeagueTable from "./LeagueTable.vue";
import {
  tableCellClass,
  tableHeadCellClass,
  tableHeadRowClass,
  tableRowClass,
} from "./tableClasses";

const props = defineProps<{ fixtures: readonly FixtureWithResult[] }>();

// Stable sort: keeps the server order within each matchday.
const rows = computed(() => [...props.fixtures].sort((a, b) => a.matchDay - b.matchDay));
</script>

<template>
  <LeagueTable caption="Fixtures">
    <thead>
      <tr :class="tableHeadRowClass">
        <th scope="col" :class="[tableHeadCellClass, 'w-28 text-right']">Matchday</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-left']">Home team</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-left']">Away team</th>
        <th scope="col" :class="[tableHeadCellClass, 'text-right']">Score</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="fixture in rows" :key="fixture.fixtureId" :class="tableRowClass">
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ fixture.matchDay }}
        </td>
        <td :class="tableCellClass">{{ fixture.homeTeamName }}</td>
        <td :class="tableCellClass">{{ fixture.awayTeamName }}</td>
        <td :class="[tableCellClass, 'text-right tabular-nums']">
          {{ fixture.result ? `${fixture.result.homeGoals} – ${fixture.result.awayGoals}` : "—" }}
        </td>
      </tr>
    </tbody>
  </LeagueTable>
</template>
