<script setup lang="ts">
defineProps<{ pressed: boolean; count: number; disabled?: boolean }>();
defineEmits<{ toggle: [] }>();
</script>

<template>
  <button type="button" class="idea-like" :disabled="disabled" :aria-pressed="pressed"
    :aria-label="(pressed ? 'Убрать лайк' : 'Поставить лайк') + ' · ' + count" @click="$emit('toggle')">
    <CampusGlyph name="heart" /><span>{{ count }}</span>
  </button>
</template>

<style scoped>
.idea-like { display: inline-flex; gap: 7px; align-items: center; justify-self: start; width: max-content; min-height: 36px; border: 1px solid #472e56; border-radius: 999px; padding: 5px 12px; background: #1c1520; color: #cfb7d9; font-size: 13px; font-weight: 720; cursor: pointer; }
.idea-like:hover { border-color: #5a376e; color: #d1abe6; }
.idea-like[aria-pressed=true] { border-color: #512b5f; background: #26142a; color: #daaae7; }
.idea-like[aria-pressed=true] svg { fill: currentColor; animation: idea-like-pop 260ms cubic-bezier(.24,.78,.36,1.35); }
.idea-like:disabled { opacity: .6; cursor: default; }
@keyframes idea-like-pop { 45% { scale: 1.28; } }
@media (prefers-reduced-motion: reduce) { .idea-like[aria-pressed=true] svg { animation: none; } }
</style>
