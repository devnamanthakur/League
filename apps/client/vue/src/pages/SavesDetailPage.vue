<script setup lang="ts">
import { computed, shallowRef, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useAsyncData } from "@/composables/useAsyncData";
import { getErrorMessage, saveMembersApi, savesApi } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

const route = useRoute();
const session = useSessionStore();

const saveId = computed(() => String(route.params.saveId ?? ""));

const actionError = shallowRef("");
const actionSuccess = shallowRef("");
const pickingTeamId = shallowRef<string | null>(null);
const isStarting = shallowRef(false);
const forceMatchday = shallowRef<string | number>("");
const isForcingSim = shallowRef(false);

const { data, error, pending, load } = useAsyncData(
  async (signal) => {
    if (!saveId.value) throw new Error("No save selected.");

    const [detail, teams] = await Promise.all([
      savesApi.getDetail(saveId.value, signal),
      savesApi.getTeams(saveId.value, signal),
    ]);
    return { detail, teams };
  },
  { fallbackError: "Could not load this save." },
);

watch(
  saveId,
  () => {
    actionError.value = "";
    actionSuccess.value = "";
    forceMatchday.value = "";
    void load();
  },
  { immediate: true },
);

const detail = computed(() => data.value?.detail ?? null);
const teams = computed(() => data.value?.teams ?? null);

const isHost = computed(
  () =>
    detail.value !== null &&
    session.userId !== null &&
    detail.value.save.hostUserId === session.userId,
);
const myMember = computed(
  () => detail.value?.members.find((member) => member.userId === session.userId) ?? null,
);
const teamNameById = computed(
  () => new Map((teams.value?.teams ?? []).map((team) => [team.teamId, team.name])),
);
const myTeamName = computed(() => {
  const teamId = myMember.value?.teamId;
  return teamId ? teamName(teamId) : null;
});

function teamName(teamId: string): string {
  return teamNameById.value.get(teamId) ?? teamId;
}

async function handlePickTeam(teamId: string) {
  if (!saveId.value || pickingTeamId.value !== null) return;

  actionError.value = "";
  actionSuccess.value = "";
  pickingTeamId.value = teamId;
  try {
    await saveMembersApi.pickTeam({ saveId: saveId.value, teamId });
    actionSuccess.value = "Team picked.";
    await load();
  } catch (error) {
    actionError.value = getErrorMessage(error, "Could not pick that team.");
  } finally {
    pickingTeamId.value = null;
  }
}

async function handleStartSave() {
  if (!saveId.value || isStarting.value) return;

  actionError.value = "";
  actionSuccess.value = "";
  isStarting.value = true;
  try {
    await savesApi.start({ saveId: saveId.value });
    actionSuccess.value = "Save started.";
    await load();
  } catch (error) {
    actionError.value = getErrorMessage(error, "Could not start the save.");
  } finally {
    isStarting.value = false;
  }
}

async function handleForceSim() {
  if (!saveId.value || isForcingSim.value) return;

  const matchday = Number(forceMatchday.value);
  if (!Number.isInteger(matchday) || matchday < 1) {
    actionError.value = "Enter a matchday number of 1 or more.";
    return;
  }

  actionError.value = "";
  actionSuccess.value = "";
  isForcingSim.value = true;
  try {
    const result = await savesApi.forceSim(saveId.value, matchday);
    actionSuccess.value = `Matchday ${result.matchday} force-simulated. ${result.simulated.length} result${result.simulated.length === 1 ? "" : "s"} simulated.`;
    await load();
  } catch (error) {
    actionError.value = getErrorMessage(error, "Could not force-sim that matchday.");
  } finally {
    isForcingSim.value = false;
  }
}
</script>

<template>
  <main v-if="pending">
    <p>Loading this save…</p>
  </main>

  <main v-else-if="!detail">
    <h1>Save details</h1>
    <p role="alert" class="text-red-500">
      {{ error || "Could not load this save." }}
    </p>
    <RouterLink :to="{ name: 'saves' }" class="underline"> Back to saves </RouterLink>
  </main>

  <main v-else class="grid gap-4">
    <h1>{{ detail.save.name }}</h1>

    <nav class="grid gap-2">
      <RouterLink :to="{ name: 'saves' }" class="underline"> Back to saves </RouterLink>
      <RouterLink
        :to="{ name: 'fixtures', params: { saveId: detail.save.saveId } }"
        class="underline"
      >
        Fixtures
      </RouterLink>
      <RouterLink
        :to="{ name: 'standings', params: { saveId: detail.save.saveId } }"
        class="underline"
      >
        Standings
      </RouterLink>
    </nav>

    <p v-if="actionError" role="alert" class="text-red-500">
      {{ actionError }}
    </p>
    <p v-if="actionSuccess" role="status" class="text-green-600">
      {{ actionSuccess }}
    </p>

    <section class="grid gap-1">
      <h2>Save</h2>
      <p>Status: {{ detail.save.status }}</p>
      <p>Competition: {{ detail.competition.name }}</p>
      <p v-if="detail.currentSeason">Season: {{ detail.currentSeason.label }}</p>
      <p v-if="detail.save.status === 'lobby'">
        Invite code: <code>{{ detail.save.inviteCode }}</code>
      </p>
    </section>

    <section v-if="isHost && detail.save.status === 'lobby'" class="grid gap-2">
      <h2>Host controls</h2>
      <button
        type="button"
        :disabled="isStarting"
        class="border-2 rounded-md"
        @click="handleStartSave"
      >
        {{ isStarting ? "Starting…" : "Start save" }}
      </button>
    </section>

    <section v-if="isHost && detail.save.status === 'active'" class="grid gap-2">
      <h2>Host controls</h2>
      <form class="flex items-end gap-2" @submit.prevent="handleForceSim">
        <label class="grid gap-1" for="force-matchday">
          <span>Force-sim matchday:</span>
          <input
            id="force-matchday"
            v-model="forceMatchday"
            type="number"
            min="1"
            step="1"
            required
            class="border-2 w-28"
          />
        </label>
        <button type="submit" :disabled="isForcingSim" class="border-2 rounded-md">
          {{ isForcingSim ? "Force-simming…" : "Force-sim" }}
        </button>
      </form>
    </section>

    <section class="grid gap-2">
      <h2>Members</h2>
      <ul>
        <li v-for="member in detail.members" :key="member.saveMemberId">
          <span>{{ member.userName }}</span>
          <span> ({{ member.teamId ? teamName(member.teamId) : "no team yet" }}) </span>
          <span> {{ member.status }}</span>
          <span v-if="member.autoSim"> · auto-sim on</span>
          <span v-if="member.userId === detail.save.hostUserId"> · host</span>
        </li>
      </ul>
    </section>

    <section v-if="detail.save.status === 'lobby' && teams" class="grid gap-2">
      <h2>Pick a team</h2>
      <p v-if="myTeamName">
        You picked <strong>{{ myTeamName }}</strong
        >. Teams cannot be changed in this version.
      </p>
      <ul v-else class="grid gap-2">
        <li v-for="team in teams.teams" :key="team.teamId" class="flex items-center gap-2">
          <span>{{ team.name }}</span>
          <span v-if="team.claimedByUserName"> — claimed by {{ team.claimedByUserName }} </span>
          <button
            v-else
            type="button"
            :disabled="pickingTeamId !== null"
            class="border-2 rounded-md"
            @click="handlePickTeam(team.teamId)"
          >
            {{ pickingTeamId === team.teamId ? "Picking…" : "Pick" }}
          </button>
        </li>
      </ul>
    </section>

    <section v-if="detail.save.status === 'active'" class="grid gap-2">
      <h2>Waiting on</h2>
      <p v-if="detail.waitingOn.length === 0">No human fixtures are waiting right now.</p>
      <ul v-else>
        <li v-for="fixture in detail.waitingOn" :key="fixture.fixtureId">
          Matchday {{ fixture.matchDay }}: {{ teamName(fixture.homeTeamId) }} vs
          {{ teamName(fixture.awayTeamId) }}
        </li>
      </ul>
    </section>
  </main>
</template>
