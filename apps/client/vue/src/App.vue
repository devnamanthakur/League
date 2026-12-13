<script setup lang="ts">
  import { RouterView } from "vue-router";
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-neutral-950 px-6 text-neutral-100">
    <main class="flex w-full items-center justify-center">
      <RouterView />
    </main>
  </div>
</template>
