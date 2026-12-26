<script setup lang="ts">
import { shallowRef } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { getErrorMessage } from "@/lib/api";
import { useSessionStore } from "@/stores/session";

const router = useRouter();
const session = useSessionStore();

const name = shallowRef("");
const email = shallowRef("");
const password = shallowRef("");
const errorMessage = shallowRef("");
const isSubmitting = shallowRef(false);

async function handleSubmit() {
  if (isSubmitting.value) return;

  errorMessage.value = "";
  isSubmitting.value = true;

  try {
    // The server sets the session cookie on sign-up, so go straight
    // to the dashboard instead of leaving the user on an empty form.
    await session.signUp({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
    });
    name.value = "";
    email.value = "";
    password.value = "";
    await router.replace({ name: "dashboard" });
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "Sign up failed. Please try again.");
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Create Account</h1>

      <label class="grid gap-1" for="email">
        <span>Email:</span>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="email"
          required
          class="border-2"
        />
      </label>

      <label class="grid gap-1" for="username">
        <span>Username:</span>
        <input
          id="username"
          v-model="name"
          type="text"
          autocomplete="name"
          minlength="4"
          maxlength="20"
          required
          class="border-2"
        />
      </label>

      <label class="grid gap-1" for="password">
        <span>Password:</span>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="new-password"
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
        {{ isSubmitting ? "Creating account…" : "Create account" }}
      </button>

      <p class="text-base">
        Already have an account?
        <RouterLink :to="{ name: 'login' }" class="underline"> Log in </RouterLink>
      </p>
    </form>
  </main>
</template>
