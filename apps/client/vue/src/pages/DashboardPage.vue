<script setup lang="ts">
import { RouterLink } from "vue-router";
</script>

<template>
  <main class="grid gap-3">
    <h1 class="text-5xl">dashboard</h1>
    <RouterLink :to="{ name: 'create-save' }" class="underline">Create a save</RouterLink>
  </main>
</template>
