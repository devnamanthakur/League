<script setup lang="ts">
defineProps<{ caption?: string }>();
</script>

<template>
  <div class="overflow-x-auto rounded-lg border border-border bg-card text-card-foreground">
    <table class="w-full border-collapse text-sm">
      <caption v-if="caption" class="border-b border-border px-4 py-3 text-left font-medium">
        {{
          caption
        }}
      </caption>
      <slot />
    </table>
  </div>
</template>
