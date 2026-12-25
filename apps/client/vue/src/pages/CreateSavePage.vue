<script setup lang="ts">
import type { Competition, Save } from "@league/shared";
import { computed, onMounted, onUnmounted, shallowRef } from "vue";

// POST /api/saves → saves.routes.ts (requireAuth + validate(saveInput))
const name = shallowRef("");
const competitionId = shallowRef("");
const competitions = shallowRef<Competition[]>([]);

const errorMessage = shallowRef("");
const successMessage = shallowRef("");
const isSubmitting = shallowRef(false);

const canSubmit = computed(() => !isSubmitting.value && competitions.value.length > 0);

const competitionPlaceholder = computed(() =>
  competitions.value.length === 0 ? "Loading competitions…" : "Select a competition",
);

const controller = new AbortController();

async function loadCompetitions() {
  try {
    const response = await fetch("/api/competitions", {
      signal: controller.signal,
    });

    if (!response.ok) {
      const problem = (await response.json()) as { message?: string };
      errorMessage.value = problem.message ?? "Could not load competitions";
      return;
    }

    const data = (await response.json()) as { competitions: Competition[] };
    competitions.value = data.competitions;
  } catch (error) {
    // Abort is expected when leaving the page mid-request — ignore it.
    if (error instanceof DOMException && error.name === "AbortError") return;
    errorMessage.value = "Could not reach the server";
  }
}

onMounted(() => {
  void loadCompetitions();
});

onUnmounted(() => {
  controller.abort();
});

async function handleSubmit() {
  errorMessage.value = "";
  successMessage.value = "";
  isSubmitting.value = true;

  try {
    const response = await fetch("/api/saves", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: name.value.trim(),
        competitionId: competitionId.value,
      }),
    });

    if (!response.ok) {
      const problem = (await response.json()) as { message?: string };
      errorMessage.value = problem.message ?? "Sorry, creating the save failed";
      return;
    }

    const { save } = (await response.json()) as { save: Save };
    successMessage.value = `Save "${save.name}" created! Invite code: ${save.inviteCode}`;
    name.value = "";
    competitionId.value = "";
  } catch (error) {
    if (error instanceof Error) {
      errorMessage.value = error.message;
    } else {
      errorMessage.value = "Something went wrong";
    }
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Create Save</h1>

      <h2>Save name:</h2>
      <input v-model="name" type="text" minlength="4" maxlength="20" required class="border-2" />

      <h2>Competition:</h2>
      <select
        v-model="competitionId"
        required
        :disabled="competitions.length === 0"
        class="border-2"
      >
        <option value="" disabled>{{ competitionPlaceholder }}</option>
        <option
          v-for="competition in competitions"
          :key="competition.competitionId"
          :value="competition.competitionId"
        >
          {{ competition.name }}
        </option>
      </select>

      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-green-600">{{ successMessage }}</p>

      <button type="submit" :disabled="!canSubmit" class="border-2 rounded-md">
        {{ isSubmitting ? "Creating…" : "Create save" }}
      </button>
    </form>
  </main>
</template>
