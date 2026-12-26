<script setup lang="ts">
import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import { StandingsTable } from "@/components/league-table";
import { useAsyncData } from "@/composables/useAsyncData";
import { savesApi } from "@/lib/api";

const route = useRoute();
const saveId = computed(() => String(route.params.saveId ?? ""));

const { data, error, pending, load } = useAsyncData(
  async (signal) => {
    if (!saveId.value) throw new Error("No save selected.");
    const response = await savesApi.getStandings(saveId.value, signal);
    return response.standings;
  },
  { fallbackError: "There was an error loading the standings." },
);
watch(saveId, load, { immediate: true });

const standings = computed(() => data.value ?? []);
</script>

<template>
  <main>
    <h1>STANDINGS:</h1>

    <p v-if="pending">Standings are loading…</p>
    <p v-else-if="error" role="alert" class="text-red-500">{{ error }}</p>
    <p v-else-if="standings.length === 0">There are no standings for this save yet.</p>
    <StandingsTable v-else :standings="standings" />
  </main>
</template>
