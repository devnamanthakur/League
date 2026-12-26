<script setup lang="ts">
import { RouterLink } from "vue-router";
</script>

<template>
  <main>
    <h1>Page not found</h1>
    <p>That page does not exist.</p>
    <RouterLink to="/" class="underline">Go to the home page</RouterLink>
  </main>
</template>
