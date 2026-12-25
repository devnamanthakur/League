<script setup lang="ts">
import { shallowRef } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const email = shallowRef("");
const password = shallowRef("");
const errorMessage = shallowRef("");
const isSubmitting = shallowRef(false);

async function handleSubmit() {
  errorMessage.value = "";
  isSubmitting.value = true;

  try {
    const response = await fetch("/api/auth/logIn", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({ email: email.value, password: password.value }),
    });

    if (!response.ok) {
      const problem = (await response.json()) as { message?: string };
      errorMessage.value = problem.message ?? "Sorry, log in failed. Please try again.";
      return;
    }

    email.value = "";
    password.value = "";
    await router.replace("/dashboard");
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
      <h1>Log In</h1>
      <h2>Email:</h2>
      <input v-model="email" type="email" autocomplete="email" required class="border-2" />
      <h2>Password</h2>
      <input
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        class="border-2"
      />
      <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
      <button type="submit" :disabled="isSubmitting" class="border-2 rounded-md">
        {{ isSubmitting ? "Logging in…" : "Log in" }}
      </button>
    </form>
  </main>
</template>
