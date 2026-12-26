<script setup lang="ts">
import type { Save } from "@league/shared";
import { onBeforeUnmount, onMounted, shallowRef } from "vue";
import { RouterLink } from "vue-router";
import { getErrorMessage, isAbortError, savesApi } from "@/lib/api";

const saves = shallowRef<Save[]>([]);
const errorMessage = shallowRef("");
const isLoading = shallowRef(true);

const controller = new AbortController();

async function loadSaves() {
  try {
    saves.value = await savesApi.list(controller.signal);
  } catch (error) {
    if (isAbortError(error)) return;
    errorMessage.value = getErrorMessage(error, "There was an error loading the saves.");
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  void loadSaves();
});

onBeforeUnmount(() => {
  controller.abort();
});
</script>

<template>
  <main class="grid w-full max-w-xl gap-4 p-6">
    <header class="grid gap-1">
      <h1 class="text-3xl font-bold">Saves</h1>
      <h2 class="text-gray-500">Saves that you are part of</h2>
    </header>

    <p v-if="isLoading" class="text-gray-500">Loading saves…</p>
    <p v-else-if="errorMessage" role="alert" class="text-red-500">
      {{ errorMessage }}
    </p>
    <p v-else-if="saves.length === 0" class="text-gray-500">You have no saves yet.</p>
    <ul v-else class="grid gap-2">
      <li v-for="save in saves" :key="save.saveId">
        <RouterLink
          :to="{ name: 'save-detail', params: { saveId: save.saveId } }"
          class="flex items-center justify-between gap-4 rounded-lg border p-3 hover:bg-gray-50"
        >
          <span class="font-semibold">{{ save.name }}</span>
          <span
            class="rounded-full bg-gray-100 px-2 py-0.5 text-xs uppercase tracking-wide text-gray-600"
          >
            {{ save.status }}
          </span>
        </RouterLink>
      </li>
    </ul>
  </main>
</template>
