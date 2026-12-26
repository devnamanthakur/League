<script setup lang="ts">
import { shallowRef } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { authApi, getErrorMessage } from "@/lib/api";

const router = useRouter();

const errorMessage = shallowRef("");
const isLoggingOut = shallowRef(false);

async function handleLogout() {
  errorMessage.value = "";
  isLoggingOut.value = true;

  try {
    await authApi.logOut();
    await router.replace({ name: "login" });
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "There was an error logging out.");
  } finally {
    isLoggingOut.value = false;
  }
}
</script>

<template>
  <main class="grid gap-3">
    <h1 class="text-3xl font-bold">Dashboard</h1>
    <h2 class="text-xl">Welcome to League!</h2>

    <button
      type="button"
      :disabled="isLoggingOut"
      class="justify-self-start border-2 rounded-md px-3 py-1"
      @click="handleLogout"
    >
      {{ isLoggingOut ? "Logging out…" : "Log out" }}
    </button>

    <p v-if="errorMessage" role="alert" class="text-red-500">
      {{ errorMessage }}
    </p>

    <nav class="grid gap-2">
      <RouterLink :to="{ name: 'create-save' }" class="underline"> Create Save </RouterLink>
      <RouterLink to="/join-save" class="underline">Join Save</RouterLink>
      <RouterLink :to="{ name: 'saves' }" class="underline">Saves</RouterLink>
    </nav>
  </main>
</template>
