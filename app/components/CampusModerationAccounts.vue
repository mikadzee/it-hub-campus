<script setup lang="ts">
import { campusRoleLabels, type CampusRole } from '#shared/campus-roles';

type Entry = { id: number; name: string; city: string; role: CampusRole; blocked: boolean; canManage: boolean; restriction: { reason: string; expiresAt: number | null } | null };
const props = defineProps<{ accountId?: number }>();
const search = ref('');
const term = ref('');
const restricted = ref(false);
const exact = ref(props.accountId);
watch(() => props.accountId, id => { exact.value = id; });
const { data: accounts, status, error, refresh } = await useFetch<Entry[]>('/api/campus/moderation/accounts', {
  query: computed(() => ({ q: term.value || undefined, id: exact.value, restricted: restricted.value ? 1 : undefined })),
  default: () => [],
});
const selected = ref<Entry>();
const reason = ref('');
const period = ref<number | 'permanent'>(60);
const busy = ref(false);
const feedback = ref('');
const failed = ref(false);
const restrictionEnd = (date: number) => new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow',
}).format(date);

function searchAccounts() { exact.value = undefined; term.value = search.value.trim(); }
function open(entry: Entry) {
  selected.value = entry;
  reason.value = '';
  period.value = 60;
  feedback.value = '';
}
async function update(entry: Entry, action: 'organizer' | 'restrict' | 'lift') {
  if (busy.value || !entry.canManage || (action === 'restrict' && !reason.value.trim())) return;
  busy.value = true;
  feedback.value = '';
  failed.value = false;
  const body = {
    id: entry.id, action, enabled: entry.role !== 'organizer',
    minutes: period.value === 'permanent' ? null : period.value, reason: reason.value,
  };
  try {
    await $fetch('/api/campus/moderation/accounts', { method: 'PATCH', body });
    selected.value = undefined;
    feedback.value = 'Изменение сохранено в журнале.';
    await refresh();
  } catch {
    failed.value = true;
    feedback.value = 'Не удалось сохранить изменение. Обнови список и попробуй снова.';
  } finally { busy.value = false; }
}
</script>

<template>
  <section class="v4-panel v4-stack">
    <div class="v4-head"><div><h2>Аккаунты и права</h2><p class="v4-muted">Поиск, роли организаторов и ограничения на сообщения</p></div></div>
    <form class="v4-toolbar" @submit.prevent="searchAccounts">
      <input v-model="search" type="search" aria-label="Поиск аккаунтов" placeholder="Имя, город или ID">
      <button class="v4-button" type="submit">Найти</button>
      <button class="v4-button" type="button" :aria-pressed="restricted" @click="restricted = !restricted; exact = undefined">С ограничениями</button>
    </form>
    <p v-if="feedback" :class="{ 'v4-error': failed }" role="status">{{ feedback }}</p>
    <p v-if="error" class="v4-error" role="alert">Не удалось загрузить аккаунты. <button class="v4-link" @click="refresh()">Повторить</button></p>
    <p v-else-if="status === 'pending'" class="v4-muted">Загружаем аккаунты…</p>
    <p v-else-if="!accounts.length" class="v4-muted">Аккаунты по этим условиям не найдены.</p>
    <article v-for="entry in accounts" :key="entry.id" class="moderation-account">
      <div>
        <NuxtLink class="v4-link" :to="'/profile/' + entry.id">{{ entry.name }}</NuxtLink>
        <p class="v4-muted">{{ [entry.city, 'ID ' + entry.id, campusRoleLabels[entry.role], entry.blocked ? 'Вход заблокирован' : ''].filter(Boolean).join(' · ') }}</p>
        <p v-if="entry.restriction" class="v4-error">
          Сообщения ограничены {{ entry.restriction.expiresAt === null ? 'бессрочно' : 'до ' + restrictionEnd(entry.restriction.expiresAt) + ' МСК' }}.
          {{ entry.restriction.reason }}
        </p>
      </div>
      <button v-if="entry.canManage" class="v4-button" :disabled="busy" @click="open(entry)">Управлять</button>
      <div v-if="selected?.id === entry.id" class="v4-stack moderation-actions">
        <div class="v4-inline">
          <button v-if="entry.role === 'student' || entry.role === 'organizer'" class="v4-button" :disabled="busy" @click="update(entry, 'organizer')">
            {{ entry.role === 'organizer' ? 'Отозвать роль организатора' : 'Дать роль организатора' }}
          </button>
          <button v-if="entry.restriction" class="v4-button" :disabled="busy" @click="update(entry, 'lift')">Снять ограничение</button>
          <button class="v4-link" :disabled="busy" @click="selected = undefined">Закрыть</button>
        </div>
        <form class="v4-form" @submit.prevent="update(entry, 'restrict')">
          <label>Срок ограничения
            <select v-model="period">
              <option :value="15">15 минут</option><option :value="60">1 час</option>
              <option :value="1440">1 день</option><option :value="10080">7 дней</option>
              <option :value="43200">30 дней</option><option value="permanent">Бессрочно</option>
            </select>
          </label>
          <label>Причина<textarea v-model="reason" required maxlength="500" rows="2" placeholder="Причину увидит этот пользователь" /></label>
          <button class="v4-button primary" :disabled="busy || !reason.trim()">{{ period === 'permanent' ? 'Запретить писать бессрочно' : 'Ограничить отправку' }}</button>
        </form>
      </div>
    </article>
  </section>
</template>

<style scoped>
.moderation-account { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 14px 0; border-top: 1px solid var(--v4-line); overflow-wrap: anywhere; }
.moderation-account p { margin-top: 5px; font-size: 13px; }
.moderation-actions { grid-column: 1 / -1; padding: 14px; background: #1f1427; border-radius: 12px; }
</style>
