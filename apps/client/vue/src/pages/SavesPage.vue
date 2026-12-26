<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { useAsyncData } from "@/composables/useAsyncData";
import { savesApi } from "@/lib/api";

const { data, error, pending, load } = useAsyncData((signal) => savesApi.list(signal), {
  fallbackError: "There was an error loading the saves.",
});
void load();

const saves = computed(() => data.value ?? []);
</script>

<template>
  <main>
    <h1>SAVES</h1>
    <h2>Saves that you are part of:</h2>

    <p v-if="pending">Your saves are loading…</p>
    <p v-else-if="error" role="alert" class="text-red-500">{{ error }}</p>
    <p v-else-if="saves.length === 0">You have no saves yet.</p>
    <ul v-else>
      <li v-for="save in saves" :key="save.saveId">
        <RouterLink :to="{ name: 'save-detail', params: { saveId: save.saveId } }">
          <span>{{ save.name }}</span> <span>{{ save.status }}</span>
        </RouterLink>
      </li>
    </ul>
  </main>
</template>
