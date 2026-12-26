<script setup lang="ts">
import { shallowRef } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { getErrorMessage } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

const router = useRouter();
const session = useSessionStore();

const errorMessage = shallowRef("");
const isLoggingOut = shallowRef(false);

async function handleLogOut() {
  if (isLoggingOut.value) return;

  errorMessage.value = "";
  isLoggingOut.value = true;

  try {
    await session.logOut();
    // Only leave the dashboard once the server has cleared the session.
    await router.replace({ name: "login" });
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "There was an error logging out.");
  } finally {
    isLoggingOut.value = false;
  }
}
</script>

<template>
  <main>
    <h1>Dashboard</h1>
    <h2>WELCOME TO LEAGUE !!</h2>

    <button
      type="button"
      :disabled="isLoggingOut"
      class="border-2 rounded-md"
      @click="handleLogOut"
    >
      {{ isLoggingOut ? "Logging out…" : "Log out" }}
    </button>

    <p v-if="errorMessage" role="alert" class="text-red-500">
      {{ errorMessage }}
    </p>

    <nav class="grid gap-2">
      <RouterLink :to="{ name: 'create-save' }">Create Save</RouterLink>
      <RouterLink :to="{ name: 'join-save' }">Join Save</RouterLink>
      <RouterLink :to="{ name: 'saves' }">Saves</RouterLink>
    </nav>
  </main>
</template>
