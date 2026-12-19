<script setup lang="ts">
type Entry = { id: number; actor: string; action: string; targetType: string; targetId: string; targetName?: string; details: string; createdAt: string };
const before = ref<number>();
const previous = ref<number[]>([]);
const { data, error, refresh, status } = await useFetch<{ entries: Entry[]; hasOlder: boolean }>('/api/campus/moderation/log', { query: { before } });
const labels: Record<string, string> = {
  organizer_grant: 'Выдал роль организатора', organizer_revoke: 'Отозвал роль организатора',
  writing_timeout: 'Ограничил сообщения', writing_ban: 'Бессрочно запретил сообщения', writing_lift: 'Снял ограничение',
  community_create: 'Создал сообщество', community_edit: 'Изменил сообщество', community_enable: 'Открыл сообщество', community_disable: 'Скрыл сообщество',
  event_create: 'Создал мероприятие', event_edit: 'Изменил мероприятие', event_archive: 'Убрал мероприятие с афиши', event_restore: 'Вернул мероприятие',
  idea_publish: 'Опубликовал идею', idea_reject: 'Отклонил идею', idea_comment_delete: 'Удалил комментарий к идее',
  project_comment_delete: 'Удалил комментарий к проекту', project_report_dismiss: 'Отклонил жалобу',
};
const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow' });
function older() {
  const last = data.value?.entries.at(-1);
  if (!last) return;
  previous.value.push(before.value ?? 0);
  before.value = last.id;
}
function newer() { before.value = previous.value.pop() || undefined; }
</script>

<template>
  <section class="v4-panel v4-stack">
    <div class="v4-head"><div><h2>Журнал действий</h2><p class="v4-muted">Действие, исполнитель, объект и время по Москве</p></div><button class="v4-button" :disabled="status === 'pending'" @click="refresh()">Обновить</button></div>
    <p v-if="error" class="v4-error">Не удалось загрузить журнал.</p>
    <p v-else-if="status === 'pending'" class="v4-muted">Загружаем журнал…</p>
    <p v-else-if="!data?.entries.length" class="v4-muted">Записей пока нет.</p>
    <article v-for="entry in data?.entries" :key="entry.id" class="moderation-log-row">
      <div><strong>{{ labels[entry.action] ?? entry.action }}</strong><p>{{ entry.actor }} · {{ entry.targetName ?? entry.targetId }}</p><p v-if="entry.details" class="v4-muted">{{ entry.details }}</p></div>
      <time :datetime="entry.createdAt">{{ date.format(new Date(entry.createdAt)) }}</time>
    </article>
    <div v-if="previous.length || data?.hasOlder" class="v4-inline">
      <button class="v4-button" :disabled="!previous.length || status === 'pending'" @click="newer">Новые</button>
      <button class="v4-button" :disabled="!data?.hasOlder || status === 'pending'" @click="older">Более ранние</button>
    </div>
  </section>
</template>

<style scoped>
.moderation-log-row { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-top: 1px solid var(--v4-line); padding: 11px 0; overflow-wrap: anywhere; }
.moderation-log-row p, .moderation-log-row time { font-size: 13px; }
</style>
