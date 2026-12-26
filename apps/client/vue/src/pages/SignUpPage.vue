<script setup lang="ts">
import { shallowRef } from "vue";
import { authApi, getErrorMessage } from "@/lib/api";

const name = shallowRef("");
const email = shallowRef("");
const password = shallowRef("");

const errorMessage = shallowRef("");
const successMessage = shallowRef("");
const isSubmitting = shallowRef(false);

async function handleSubmit() {
  errorMessage.value = "";
  successMessage.value = "";
  isSubmitting.value = true;

  try {
    const displayName = name.value.trim();

    await authApi.signUp({
      name: displayName,
      email: email.value,
      password: password.value,
    });

    successMessage.value = `Welcome ${displayName}! Your account was created.`;
    name.value = "";
    email.value = "";
    password.value = "";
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

      <label class="grid gap-1">
        <span>Email:</span>
        <input v-model="email" type="email" autocomplete="email" required class="border-2" />
      </label>

      <label class="grid gap-1">
        <span>Username:</span>
        <input
          v-model="name"
          type="text"
          autocomplete="name"
          minlength="4"
          maxlength="20"
          required
          class="border-2"
        />
      </label>

      <label class="grid gap-1">
        <span>Password:</span>
        <input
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
      <p v-if="successMessage" role="status" class="text-green-600">
        {{ successMessage }}
      </p>

      <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
        {{ isSubmitting ? "Creating account…" : "Create account" }}
      </button>
    </form>
  </main>
</template>
