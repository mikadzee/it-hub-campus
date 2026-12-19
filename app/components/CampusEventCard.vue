<script setup lang="ts">
import type { CampusOpportunity } from '#shared/opportunities';
const props = defineProps<{ item: CampusOpportunity; saved: boolean; busy?: boolean }>();
defineEmits<{ bookmark: [] }>();
const date = computed(() => campusDate(props.item.startsAt) || props.item.date);
</script>
<template>
  <article class="v4-panel v4-event-card">
    <NuxtLink v-if="item.photo" class="v4-event-media" :to="'/events/' + item.id" :aria-label="item.title">
      <img class="v4-cover" :src="item.photo" alt="" loading="lazy" decoding="async">
    </NuxtLink>
    <div class="v4-stack">
      <div class="v4-inline"><span class="v4-badge">{{ item.category }}</span><small v-if="item.demo" class="v4-muted">Демо</small></div>
      <p class="v4-muted">{{ [date, item.time].filter(Boolean).join(' · ') }}</p>
      <h2><NuxtLink :to="'/events/' + item.id">{{ item.title }}</NuxtLink></h2>
      <p v-if="item.place">{{ item.place }}</p>
      <p v-if="item.status || item.past || item.capacity" class="v4-muted">
        {{ item.status || (item.past ? 'Завершено' : 'Свободно мест: ' + Math.max(0, (item.capacity ?? 0) - (item.participants ?? 0))) }}
      </p>
      <progress v-if="item.capacity" :value="item.participants ?? 0" :max="item.capacity" :aria-label="'Заполнено мест: ' + (item.participants ?? 0) + ' из ' + item.capacity" />
      <button type="button" class="v4-button" :aria-pressed="saved" :disabled="busy" @click="$emit('bookmark')">{{ saved ? 'Сохранено' : 'Сохранить' }}</button>
    </div>
  </article>
</template>
