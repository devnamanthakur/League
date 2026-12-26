<script setup lang="ts">
import { RouterLink, useRoute } from "vue-router";

const route = useRoute();
</script>

<template>
  <main class="grid gap-3">
    <h1 class="text-3xl font-bold">Save details</h1>
    <p class="text-gray-500">Save ID: {{ route.params.saveId }}</p>
    <RouterLink :to="{ name: 'saves' }" class="underline"> Back to saves </RouterLink>
  </main>
</template>
