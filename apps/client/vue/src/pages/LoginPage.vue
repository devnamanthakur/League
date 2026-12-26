<script setup lang="ts">
import { shallowRef } from "vue";
import { useRouter } from "vue-router";
import { authApi, getErrorMessage } from "@/lib/api";

const router = useRouter();

const email = shallowRef("");
const password = shallowRef("");
const errorMessage = shallowRef("");
const isSubmitting = shallowRef(false);

async function handleSubmit() {
  errorMessage.value = "";
  isSubmitting.value = true;

  try {
    await authApi.logIn({
      email: email.value,
      password: password.value,
    });

    email.value = "";
    password.value = "";
    await router.replace({ name: "dashboard" });
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "Sorry, log in failed. Please try again.");
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Log In</h1>

      <label class="grid gap-1">
        <span>Email:</span>
        <input v-model="email" type="email" autocomplete="email" required class="border-2" />
      </label>

      <label class="grid gap-1">
        <span>Password:</span>
        <input
          v-model="password"
          type="password"
          autocomplete="current-password"
          minlength="8"
          maxlength="25"
          required
          class="border-2"
        />
      </label>

      <p v-if="errorMessage" role="alert" class="text-red-500">
        {{ errorMessage }}
      </p>

      <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
        {{ isSubmitting ? "Logging in…" : "Log in" }}
      </button>
    </form>
  </main>
</template>
