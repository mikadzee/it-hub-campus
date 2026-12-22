<script setup lang="ts">
import { canModerate, campusRoleLabels } from '#shared/campus-roles';
import type { CampusOpportunity } from '#shared/opportunities';

const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const allowed = computed(() => canModerate(account.value?.role));
const admin = computed(() => account.value?.role === 'admin');
const route = useRoute();
const targetAccount = computed(() => /^\d+$/.test(String(route.query.user ?? '')) ? Number(route.query.user) : undefined);
const section = ref<'ideas' | 'reports' | 'campus' | 'accounts' | 'communities' | 'log'>(targetAccount.value ? 'accounts' : 'ideas');
watch(targetAccount, id => { if (id) section.value = 'accounts'; });
const { data: ideas, refresh, status, error } = await useFetch<CampusOpportunity[]>('/api/campus/moderation/ideas', {
  immediate: allowed.value, default: () => [],
});
const reviewing = ref<CampusOpportunity>();
const response = ref('');
const busy = ref(false);
const result = ref('');
const failed = ref(false);

function review(item: CampusOpportunity) {
  reviewing.value = item;
  response.value = '';
  result.value = '';
}

async function decide(decision: 'Опубликована' | 'Отклонена') {
  if (!reviewing.value || busy.value || (decision === 'Отклонена' && !response.value.trim())) return;
  busy.value = true;
  result.value = '';
  failed.value = false;
  try {
    await $fetch('/api/campus/moderation/ideas', {
      method: 'PATCH', body: { id: reviewing.value.id, status: decision, response: response.value },
    });
    reviewing.value = undefined;
    result.value = decision === 'Опубликована' ? 'Идея опубликована.' : 'Идея отклонена.';
    await refresh();
  } catch {
    failed.value = true;
    result.value = 'Не удалось сохранить решение. Обнови очередь и попробуй снова.';
  } finally { busy.value = false; }
}

useHead({ title: 'Панель модерации · IThub Socialnet' });
</script>

<template>
  <div class="v4-stack moderation">
    <header class="v4-panel moderation-heading">
      <div>
        <h1>Панель модерации</h1>
        <p v-if="allowed && account">{{ account.name }} <span class="v4-badge">{{ campusRoleLabels[account.role] }}</span></p>
      </div>
      <div v-if="allowed" class="moderation-queue-total"><strong>{{ ideas.length }}</strong><span>идей в очереди</span></div>
    </header>
    <div v-if="!allowed" class="v4-panel v4-stack">
      <p>Панель доступна модераторам и администраторам.</p>
      <NuxtLink v-if="!account" class="v4-link" to="/auth?next=/admin">Войти</NuxtLink>
    </div>
    <template v-else>
      <nav class="v4-inline" aria-label="Разделы панели">
        <button class="v4-button" :aria-pressed="section === 'accounts'" @click="section = 'accounts'">Аккаунты и права</button>
        <button class="v4-button" :aria-pressed="section === 'communities'" @click="section = 'communities'">Сообщества</button>
        <NuxtLink class="v4-button" to="/events/manage">Мероприятия</NuxtLink>
        <button class="v4-button" :aria-pressed="section === 'log'" @click="section = 'log'">Журнал действий</button>
        <button class="v4-button" :aria-pressed="section === 'ideas'" @click="section = 'ideas'">Очередь идей</button>
        <button class="v4-button" :aria-pressed="section === 'reports'" @click="section = 'reports'">Жалобы на комментарии</button>
        <button v-if="admin" class="v4-button" :aria-pressed="section === 'campus'" @click="section = 'campus'">Управление кампусом</button>
      </nav>
      <section v-if="section === 'ideas'" class="v4-panel v4-stack">
        <div class="v4-head"><h2>Идеи на рассмотрении</h2><button class="v4-button" :disabled="status === 'pending'" @click="refresh()">Обновить</button></div>
        <p v-if="result" :class="{ 'v4-error': failed }" role="status">{{ result }}</p>
        <p v-if="error" class="v4-error" role="alert">Не удалось загрузить очередь.</p>
        <p v-else-if="status === 'pending' && !ideas.length" class="v4-muted">Загружаем идеи…</p>
        <p v-else-if="!ideas.length" class="v4-muted">Все идеи рассмотрены.</p>
        <article v-for="idea in ideas" :key="idea.id" class="moderation-entry">
          <div class="moderation-entry-info">
            <NuxtLink :to="'/ideas/' + idea.id"><strong>{{ idea.title }}</strong></NuxtLink>
            <p class="v4-muted">{{ [idea.author, idea.city, idea.category].filter(Boolean).join(' · ') }}</p>
            <p>{{ idea.description }}</p>
          </div>
          <button class="v4-button" :disabled="busy" @click="review(idea)">Рассмотреть</button>
          <form v-if="reviewing?.id === idea.id" class="v4-form moderation-form" @submit.prevent="decide('Опубликована')">
            <label>Ответ автору<textarea v-model="response" maxlength="3000" rows="3" placeholder="Для отклонения укажи причину" /></label>
            <div class="v4-inline">
              <button class="v4-button primary" :disabled="busy">Опубликовать</button>
              <button type="button" class="v4-button" :disabled="busy || !response.trim()" @click="decide('Отклонена')">Отклонить</button>
              <button type="button" class="v4-link" :disabled="busy" @click="reviewing = undefined">Отмена</button>
            </div>
          </form>
        </article>
      </section>
      <CampusModerationAccounts v-else-if="section === 'accounts'" :account-id="targetAccount" />
      <CampusModerationCommunities v-else-if="section === 'communities'" />
      <CampusModerationLog v-else-if="section === 'log'" />
      <CampusProjectModeration v-else-if="section === 'reports'" />
      <CampusAdministration v-else-if="admin" />
    </template>
  </div>
</template>

<style scoped>
.moderation-heading { display: flex; justify-content: space-between; align-items: center; gap: 18px; padding: clamp(18px, 3vw, 32px); background: linear-gradient(110deg, #1c1520 54%, #20132b); }
.moderation-heading h1 { margin-bottom: 8px; font-size: clamp(27px, 4vw, 42px); letter-spacing: -.05em; }
.moderation-heading p { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.moderation-queue-total { display: grid; justify-items: end; color: #cdade4; white-space: nowrap; font-size: 13px; }
.moderation-queue-total strong { font-size: 36px; line-height: 1; }
.moderation-entry { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; padding: 14px 0; border-top: 1px solid var(--v4-line); overflow-wrap: anywhere; }
.moderation-entry-info { display: grid; gap: 5px; }
.moderation-form { grid-column: 1 / -1; padding: 14px; background: #1f1427; border-radius: 12px; }
@media (max-width: 530px) { .moderation-entry { grid-template-columns: 1fr; justify-items: start; } .moderation-entry form { width: 100%; } }
</style>
