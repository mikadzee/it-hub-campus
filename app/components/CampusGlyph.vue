<script setup lang="ts">
// Lucide icon paths. License is in public/licenses/lucide.txt.
defineProps<{ name: 'heart' | 'send' | 'check' | 'check-check' | 'shield' | 'calendar-plus' }>();
</script>

<template>
  <svg class="campus-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-if="name === 'heart'" d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    <template v-else-if="name === 'send'"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></template>
    <path v-else-if="name === 'check'" d="m20 6-11 11-5-5"/>
    <template v-else-if="name === 'check-check'"><path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/></template>
    <path v-else-if="name === 'shield'" d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11"/>
    <template v-else><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18m-9 4v4m-2-2h4"/></template>
  </svg>
</template>

<style scoped>
.campus-glyph { width: 1.125em; height: 1.125em; flex: none; }
</style>
