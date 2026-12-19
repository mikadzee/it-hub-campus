<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import { canOrganizeEvents } from '#shared/campus-roles';
import type { CampusOpportunity } from '#shared/opportunities';

const { data: session } = await useCampusAccount();
const allowed = computed(() => canOrganizeEvents(session.value?.account?.role));
const { data: events, status, error, refresh } = await useFetch<CampusOpportunity[]>('/api/campus/catalog/events', {
  query: { manage: 1 }, immediate: allowed.value, default: () => [],
});
const archived = ref(false);
const editing = ref<CampusOpportunity | 'new'>();
const visible = computed(() => events.value.filter(item => Boolean(item.hidden) === archived.value));
const confirm = ref<CampusOpportunity>();
const busy = ref(false);
const feedback = ref('');
const failed = ref(false);

async function save() {
  editing.value = undefined;
  feedback.value = 'Мероприятие сохранено.';
  failed.value = false;
  await Promise.all([refresh(), refreshNuxtData('campus-home')]);
}
async function archive(item: CampusOpportunity) {
  if (busy.value) return;
  busy.value = true;
  feedback.value = '';
  failed.value = false;
  try {
    await $fetch('/api/campus/events/archive', { method: 'PATCH', body: { id: item.id, archived: !item.hidden } });
    confirm.value = undefined;
    feedback.value = item.hidden ? 'Мероприятие возвращено в афишу.' : 'Мероприятие убрано в архив.';
    await Promise.all([refresh(), refreshNuxtData('campus-home')]);
  } catch {
    failed.value = true;
    feedback.value = 'Не удалось изменить видимость мероприятия.';
  } finally { busy.value = false; }
}

useHead({ title: 'Управление мероприятиями · IThub Socialnet' });
</script>

<template>
  <div class="v4-stack">
    <NuxtLink class="v4-link" to="/events"><SvgIcon icon="icon-arrow-left" class="campus-link-arrow" aria-hidden="true" /> Афиша</NuxtLink>
    <header class="v4-head">
      <div><h1>Управление мероприятиями</h1><p class="v4-muted">Публикации, расписание и архив</p></div>
      <button v-if="allowed" class="v4-button primary" @click="editing = 'new'"><CampusGlyph name="calendar-plus" /> Создать мероприятие</button>
    </header>
    <p v-if="!allowed" class="v4-panel">Для управления мероприятиями нужна роль организатора или модератора.</p>
    <template v-else>
      <div class="v4-inline">
        <button class="v4-button" :aria-pressed="!archived" @click="archived = false; confirm = undefined">В афише</button>
        <button class="v4-button" :aria-pressed="archived" @click="archived = true; confirm = undefined">Архив</button>
      </div>
      <p v-if="feedback" :class="{ 'v4-error': failed }" role="status">{{ feedback }}</p>
      <CampusOpportunityForm v-if="editing" :key="editing === 'new' ? 'new' : editing.id" catalog="events"
        :initial="editing === 'new' ? undefined : editing" manage :show-archive="false" @cancel="editing = undefined" @saved="save" />
      <p v-if="error" class="v4-error">Не удалось загрузить список. <button class="v4-link" @click="refresh()">Повторить</button></p>
      <p v-else-if="status === 'pending'" class="v4-muted">Загружаем мероприятия…</p>
      <p v-else-if="!visible.length" class="v4-panel">В этом разделе пока нет мероприятий.</p>
      <article v-for="item in visible" :key="item.id" class="v4-panel event-manage-row">
        <div>
          <NuxtLink v-if="!item.hidden" class="v4-link" :to="'/events/' + item.id"><strong>{{ item.title }}</strong></NuxtLink>
          <strong v-else>{{ item.title }}</strong>
          <p class="v4-muted">{{ [campusDate(item.startsAt) || item.date, item.city, item.place].filter(Boolean).join(' · ') }}</p>
        </div>
        <div class="v4-inline">
          <button class="v4-button" :disabled="busy" @click="editing = item">Изменить</button>
          <button v-if="item.hidden" class="v4-button" :disabled="busy" @click="archive(item)">Восстановить</button>
          <button v-else class="v4-button" :disabled="busy" @click="confirm = item">Убрать из афиши</button>
        </div>
        <div v-if="confirm?.id === item.id" class="v4-inline event-archive-confirm">
          <span>Убрать мероприятие в архив?</span><button class="v4-button primary" :disabled="busy" @click="archive(item)">Подтвердить</button>
          <button class="v4-link" :disabled="busy" @click="confirm = undefined">Отмена</button>
        </div>
      </article>
    </template>
  </div>
</template>

<style scoped>
.event-manage-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; overflow-wrap: anywhere; }
.event-manage-row p { margin-top: 6px; }
.event-archive-confirm { grid-column: 1 / -1; padding: 10px 0 0; border-top: 1px solid var(--v4-line); }
@media (max-width: 580px) { .event-manage-row { grid-template-columns: 1fr; } }
</style>
