<script setup lang="ts">
import type { events as sampleEvents } from '#shared/campus';
const { data } = await useFetch<Array<typeof sampleEvents[number] & { demo?: boolean }>>('/api/content/events');
const route = useRoute();
const event = data.value?.find(item => item.id === route.params.id);
if (!event) throw createError({ statusCode: 404, statusMessage: 'Event not found' });
const { saved, attending, toggle } = useEventLists();
</script>

<template>
  <article v-if="event" class="campus-page">
    <NuxtLink to="/events">← Все события</NuxtLink>
    <div class="campus-section campus-panel campus-list">
      <p class="campus-muted">{{ event.demo ? "Демо · " : "" }}{{ event.category }}</p>
      <h1 class="campus-title">{{ event.title }}</h1>
      <p>{{ event.date }} · {{ event.time }} · {{ event.place }}</p>
      <p>Организатор: {{ event.organizer }}</p>
      <p>{{ event.description }}</p>
      <p v-if="event.past">Событие завершилось</p>
      <button v-else class="campus-button primary" :aria-pressed="attending.includes(event.id)" @click="toggle('attending', event.id)">{{ attending.includes(event.id) ? 'Убрать из моих событий' : 'Добавить в мои события' }}</button>
      <button class="campus-button" :aria-pressed="saved.includes(event.id)" @click="toggle('saved', event.id)">{{ saved.includes(event.id) ? 'Убрать из сохранённых' : 'Сохранить' }}</button>
    </div>
  </article>
</template>
