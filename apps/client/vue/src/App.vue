<script setup lang="ts">
import { storeToRefs } from "pinia";
import { RouterView } from "vue-router";
import { useSessionStore } from "@/stores/session";

const { isChecking } = storeToRefs(useSessionStore());
</script>

<template>
  <div class="flex justify-center items-center min-h-screen mx-auto">
    <main v-if="isChecking">
      <p>Checking your session…</p>
    </main>
    <RouterView v-else />
  </div>
</template>
