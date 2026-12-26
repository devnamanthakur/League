<script setup lang="ts">
import type { Competition } from "@league/shared";
import { computed, onBeforeUnmount, onMounted, shallowRef } from "vue";
import { competitionsApi, getErrorMessage, isAbortError, savesApi } from "@/lib/api";

const name = shallowRef("");
const competitionId = shallowRef("");
const competitions = shallowRef<Competition[]>([]);

const errorMessage = shallowRef("");
const successMessage = shallowRef("");
const isLoadingCompetitions = shallowRef(true);
const isSubmitting = shallowRef(false);

const competitionPlaceholder = computed(() =>
  isLoadingCompetitions.value ? "Loading competitions…" : "Select a competition",
);

const canSubmit = computed(() => competitionId.value !== "" && !isSubmitting.value);

const controller = new AbortController();

async function loadCompetitions() {
  try {
    competitions.value = await competitionsApi.list(controller.signal);
  } catch (error) {
    if (isAbortError(error)) return;
    errorMessage.value = getErrorMessage(error, "Could not load competitions");
  } finally {
    isLoadingCompetitions.value = false;
  }
}

onMounted(() => {
  void loadCompetitions();
});

onBeforeUnmount(() => {
  controller.abort();
});

async function handleSubmit() {
  errorMessage.value = "";
  successMessage.value = "";
  isSubmitting.value = true;

  try {
    const save = await savesApi.create({
      name: name.value.trim(),
      competitionId: competitionId.value,
    });

    successMessage.value = `Save "${save.name}" created! Invite code: ${save.inviteCode}`;
    name.value = "";
    competitionId.value = "";
  } catch (error) {
    errorMessage.value = getErrorMessage(error);
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Create Save</h1>

      <label class="grid gap-1">
        <span>Save name:</span>
        <input v-model="name" type="text" minlength="4" maxlength="20" required class="border-2" />
      </label>

      <label class="grid gap-1">
        <span>Competition:</span>
        <select
          v-model="competitionId"
          required
          :disabled="isLoadingCompetitions || competitions.length === 0"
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
      </label>

      <p v-if="errorMessage" role="alert" class="text-red-500">
        {{ errorMessage }}
      </p>
      <p v-if="successMessage" role="status" class="text-green-600">
        {{ successMessage }}
      </p>

      <button type="submit" :disabled="!canSubmit" class="border-2 rounded-md">
        {{ isSubmitting ? "Creating…" : "Create save" }}
      </button>
    </form>
  </main>
</template>
