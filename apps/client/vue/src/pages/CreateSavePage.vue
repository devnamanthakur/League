<script setup lang="ts">
import type { Save } from "@league/shared";
import { computed, shallowRef } from "vue";
import { RouterLink } from "vue-router";
import { useAsyncData } from "@/composables/useAsyncData";
import { competitionsApi, getErrorMessage, savesApi } from "@/lib/api";

const name = shallowRef("");
const competitionId = shallowRef("");
const createdSave = shallowRef<Save | null>(null);
const submitError = shallowRef("");
const isSubmitting = shallowRef(false);

const {
  data: competitions,
  error: loadError,
  pending: isLoadingCompetitions,
  load: loadCompetitions,
} = useAsyncData((signal) => competitionsApi.list(signal), {
  fallbackError: "Could not load competitions",
});
void loadCompetitions();

const competitionOptions = computed(() => competitions.value ?? []);
const errorMessage = computed(() => loadError.value || submitError.value);
const successMessage = computed(() =>
  createdSave.value
    ? `Save "${createdSave.value.name}" created! Invite code: ${createdSave.value.inviteCode}`
    : "",
);
const competitionPlaceholder = computed(() => {
  if (isLoadingCompetitions.value) return "Loading competitions…";
  if (competitionOptions.value.length === 0) {
    return "No competitions available";
  }
  return "Select a competition";
});

async function handleSubmit() {
  if (isSubmitting.value || competitionId.value.length === 0) return;

  submitError.value = "";
  createdSave.value = null;
  isSubmitting.value = true;

  try {
    createdSave.value = await savesApi.create({
      name: name.value.trim(),
      competitionId: competitionId.value,
    });
    name.value = "";
    competitionId.value = "";
  } catch (error) {
    submitError.value = getErrorMessage(error, "Sorry, creating the save failed.");
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Create Save</h1>

      <label class="grid gap-1" for="save-name">
        <span>Save name:</span>
        <input
          id="save-name"
          v-model="name"
          type="text"
          minlength="4"
          maxlength="20"
          required
          class="border-2"
        />
      </label>

      <label class="grid gap-1" for="competition">
        <span>Competition:</span>
        <select
          id="competition"
          v-model="competitionId"
          required
          :disabled="isLoadingCompetitions || competitionOptions.length === 0"
          class="border-2"
        >
          <option value="" disabled>{{ competitionPlaceholder }}</option>
          <option
            v-for="competition in competitionOptions"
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
      <RouterLink
        v-if="createdSave"
        :to="{ name: 'save-detail', params: { saveId: createdSave.saveId } }"
        class="underline"
      >
        Open the new save
      </RouterLink>

      <button
        type="submit"
        :disabled="isSubmitting || competitionId.length === 0"
        class="border-2 rounded-md"
      >
        {{ isSubmitting ? "Creating…" : "Create save" }}
      </button>
    </form>
  </main>
</template>
