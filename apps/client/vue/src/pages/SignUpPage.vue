<script setup lang="ts">
import { shallowRef } from "vue";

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
    const response = await fetch("/api/auth/signUp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        name: name.value.trim(),
        email: email.value,
        password: password.value,
      }),
    });

    if (!response.ok) {
      const problem = (await response.json()) as { message?: string };
      errorMessage.value = problem.message ?? "Sign up failed. Please try again.";
      return;
    }

    successMessage.value = `Welcome ${name.value}! Your account was created`;
    name.value = "";
    email.value = "";
    password.value = "";
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "Something went wrong";
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main>
    <form class="grid gap-3 text-xl" @submit.prevent="handleSubmit">
      <h1>Create Account</h1>
      <h2>Email:</h2>
      <input v-model="email" type="email" autocomplete="email" required class="border-2" />
      <h2>Username:</h2>
      <input
        v-model="name"
        type="text"
        autocomplete="name"
        minlength="4"
        maxlength="20"
        required
        class="border-2"
      />
      <h2>Password</h2>
      <input
        v-model="password"
        type="password"
        autocomplete="new-password"
        minlength="8"
        maxlength="25"
        required
        class="border-2"
      />
      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
      <p v-if="successMessage" class="text-green-600">{{ successMessage }}</p>
      <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
        {{ isSubmitting ? "Creating account…" : "Submit" }}
      </button>
    </form>
  </main>
</template>
