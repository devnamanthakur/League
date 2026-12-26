<script setup lang="ts">
import type { FixtureWithResult } from "@league/shared";
import { computed, shallowRef, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { FixturesTable } from "@/components/league-table";
import { useAsyncData } from "@/composables/useAsyncData";
import { fixturesApi, getErrorMessage, savesApi } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

const route = useRoute();
const session = useSessionStore();

const saveId = computed(() => String(route.params.saveId ?? ""));

const matchdayFilter = shallowRef("all");
const selectedFixtureId = shallowRef("");
const homeGoals = shallowRef<string | number>("");
const awayGoals = shallowRef<string | number>("");
const resultError = shallowRef("");
const noticeMessage = shallowRef("");
const isSubmitting = shallowRef(false);

const { data, error, pending, load } = useAsyncData(
  async (signal) => {
    if (!saveId.value) throw new Error("No save selected.");

    const [fixtureData, detailData] = await Promise.all([
      savesApi.getFixtures(saveId.value, signal),
      savesApi.getDetail(saveId.value, signal),
    ]);

    return {
      fixtures: fixtureData.fixtures,
      saveStatus: detailData.save.status,
      myTeamId:
        detailData.members.find((member) => member.userId === session.userId)?.teamId ?? null,
    };
  },
  { fallbackError: "There was an error loading the fixtures." },
);

watch(
  saveId,
  () => {
    matchdayFilter.value = "all";
    selectedFixtureId.value = "";
    homeGoals.value = "";
    awayGoals.value = "";
    resultError.value = "";
    noticeMessage.value = "";
    void load();
  },
  { immediate: true },
);

const fixtures = computed(() => data.value?.fixtures ?? []);
const saveStatus = computed(() => data.value?.saveStatus ?? "");
const myTeamId = computed(() => data.value?.myTeamId ?? null);

const pendingMine = computed(() => {
  const teamId = myTeamId.value;
  if (teamId === null) return [];
  return fixtures.value.filter(
    (fixture) =>
      fixture.result === null && (fixture.homeTeamId === teamId || fixture.awayTeamId === teamId),
  );
});

const selectedFixture = computed<FixtureWithResult | null>(
  () =>
    pendingMine.value.find((fixture) => fixture.fixtureId === selectedFixtureId.value) ??
    pendingMine.value[0] ??
    null,
);

const resultFixtureId = computed({
  get: () => selectedFixture.value?.fixtureId ?? "",
  set: (fixtureId: string) => {
    selectedFixtureId.value = fixtureId;
    resultError.value = "";
  },
});

const matchdays = computed(() =>
  [...new Set(fixtures.value.map((fixture) => fixture.matchDay))].sort((a, b) => a - b),
);

const visibleFixtures = computed(() =>
  matchdayFilter.value === "all"
    ? fixtures.value
    : fixtures.value.filter((fixture) => String(fixture.matchDay) === matchdayFilter.value),
);

async function handleSubmit() {
  const fixture = selectedFixture.value;
  if (isSubmitting.value || fixture === null) return;

  const home = Number(homeGoals.value);
  const away = Number(awayGoals.value);
  if (
    homeGoals.value === "" ||
    awayGoals.value === "" ||
    !Number.isInteger(home) ||
    !Number.isInteger(away) ||
    home < 0 ||
    away < 0
  ) {
    resultError.value = "Enter whole-number goals of 0 or more.";
    return;
  }

  resultError.value = "";
  noticeMessage.value = "";
  isSubmitting.value = true;
  try {
    const { simulated } = await fixturesApi.enterResult(fixture.fixtureId, {
      homeGoals: home,
      awayGoals: away,
    });

    homeGoals.value = "";
    awayGoals.value = "";
    selectedFixtureId.value = "";
    noticeMessage.value =
      simulated.length > 0
        ? `Result entered. ${simulated.length} other result${simulated.length === 1 ? "" : "s"} simulated.`
        : "Result entered.";
    await load();
  } catch (error) {
    resultError.value = getErrorMessage(error, "Could not enter that result.");
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main class="grid gap-3">
    <h1>Fixtures</h1>
    <h2>Fixtures for this save</h2>

    <nav v-if="saveId" class="grid gap-2">
      <RouterLink :to="{ name: 'save-detail', params: { saveId } }"> Save details </RouterLink>
      <RouterLink :to="{ name: 'standings', params: { saveId } }"> Standings </RouterLink>
    </nav>

    <p v-if="noticeMessage && !pending" role="status" class="text-green-600">
      {{ noticeMessage }}
    </p>

    <p v-if="pending">Your fixtures are loading…</p>
    <p v-else-if="error" role="alert" class="text-red-500">{{ error }}</p>
    <p v-else-if="fixtures.length === 0">
      There are no fixtures for this save yet. If the save has not started, the host needs to start
      it from the save details page.
    </p>
    <template v-else>
      <section v-if="saveStatus === 'active'" class="grid gap-2">
        <h2>Enter your result</h2>
        <p v-if="pendingMine.length === 0">You have no pending fixtures to enter.</p>
        <form
          v-else-if="selectedFixture"
          class="flex flex-wrap items-end gap-3 border-2 rounded-md p-3"
          @submit.prevent="handleSubmit"
        >
          <label class="grid gap-1" for="result-fixture">
            <span>Your fixture:</span>
            <select id="result-fixture" v-model="resultFixtureId" class="border-2">
              <option
                v-for="fixture in pendingMine"
                :key="fixture.fixtureId"
                :value="fixture.fixtureId"
              >
                Matchday {{ fixture.matchDay }}: {{ fixture.homeTeamName }} vs
                {{ fixture.awayTeamName }}
              </option>
            </select>
          </label>

          <label class="grid gap-1" for="result-home-goals">
            <span>{{ selectedFixture.homeTeamName }} goals</span>
            <input
              id="result-home-goals"
              v-model="homeGoals"
              type="number"
              min="0"
              step="1"
              required
              class="border-2 w-20"
            />
          </label>

          <label class="grid gap-1" for="result-away-goals">
            <span>{{ selectedFixture.awayTeamName }} goals</span>
            <input
              id="result-away-goals"
              v-model="awayGoals"
              type="number"
              min="0"
              step="1"
              required
              class="border-2 w-20"
            />
          </label>

          <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
            {{ isSubmitting ? "Entering…" : "Enter result" }}
          </button>

          <p v-if="resultError" role="alert" class="text-red-500">
            {{ resultError }}
          </p>
        </form>
      </section>

      <label class="flex items-center gap-2" for="matchday-filter">
        <span>Show matchday:</span>
        <select id="matchday-filter" v-model="matchdayFilter" class="border-2">
          <option value="all">All matchdays</option>
          <option v-for="matchday in matchdays" :key="matchday" :value="String(matchday)">
            Matchday {{ matchday }}
          </option>
        </select>
      </label>

      <FixturesTable :fixtures="visibleFixtures" />
    </template>
  </main>
</template>
