<script setup lang="ts">
import { INVITE_CODE_LENGTH } from "@league/shared";
import { shallowRef } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { getErrorMessage, savesApi } from "@/lib/api";

const router = useRouter();

const inviteCode = shallowRef("");
const errorMessage = shallowRef("");
const isSubmitting = shallowRef(false);

async function handleSubmit() {
  if (isSubmitting.value) return;

  errorMessage.value = "";
  isSubmitting.value = true;

  try {
    const member = await savesApi.join({
      inviteCode: inviteCode.value.trim().toLowerCase(),
    });
    await router.replace({
      name: "save-detail",
      params: { saveId: member.saveId },
    });
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "Could not join that save.");
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Join Save</h1>

      <label class="grid gap-1" for="invite-code">
        <span>Invite code:</span>
        <input
          id="invite-code"
          v-model="inviteCode"
          type="text"
          autocomplete="off"
          :minlength="INVITE_CODE_LENGTH"
          :maxlength="INVITE_CODE_LENGTH"
          required
          class="border-2"
        />
      </label>

      <p v-if="errorMessage" role="alert" class="text-red-500">
        {{ errorMessage }}
      </p>

      <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
        {{ isSubmitting ? "Joining…" : "Join save" }}
      </button>

      <RouterLink :to="{ name: 'saves' }" class="text-base underline">
        Back to your saves
      </RouterLink>
    </form>
  </main>
</template>
