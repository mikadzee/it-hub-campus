<script setup lang="ts">
type Community = { slug: string; title: string; summary: string; rules: string; icon: string; accent: string; position: number; enabled: boolean };
const { data, refresh, status, error } = await useFetch<(Community & { members: number; messages: number })[]>('/api/admin/discussion-categories', { default: () => [] });
const form = ref<Community>();
const editingExisting = ref(false);
const busy = ref(false);
const feedback = ref('');
const failed = ref(false);
const icons = [{ value: 'icon-users', text: 'Участники' }, { value: 'icon-folder', text: 'Разработка' },
  { value: 'icon-idea', text: 'Идеи' }, { value: 'icon-calendar', text: 'Учёба' }];

function edit(item?: Community) {
  feedback.value = '';
  editingExisting.value = !!item;
  form.value = item ? { ...item } : {
    slug: '', title: '', summary: '', rules: '', icon: 'icon-users', accent: 'lilac',
    position: Math.min(10000, Math.max(0, ...data.value.map(item => item.position)) + 10), enabled: true,
  };
}
async function save() {
  if (!form.value || busy.value) return;
  busy.value = true;
  failed.value = false;
  feedback.value = '';
  try {
    await $fetch('/api/admin/discussion-categories', { method: 'PUT', body: { ...form.value, create: !editingExisting.value } });
    form.value = undefined;
    feedback.value = 'Сообщество обновлено.';
    await Promise.all([refresh(), refreshNuxtData(['campus-home', 'campus-community-chats'])]);
  } catch (error) {
    failed.value = true;
    feedback.value = (error as { statusCode?: number }).statusCode === 409
      ? 'Этот адрес уже занят сообществом.' : 'Не удалось сохранить сообщество. Проверь поля и попробуй снова.';
  } finally { busy.value = false; }
}
</script>

<template>
  <section class="v4-panel v4-stack">
    <div class="v4-head"><div><h2>Сообщества</h2><p class="v4-muted">Правила, порядок и доступность чатов</p></div><button class="v4-button primary" :disabled="busy" @click="edit()">Создать сообщество</button></div>
    <p v-if="feedback" :class="{ 'v4-error': failed }" role="status">{{ feedback }}</p>
    <form v-if="form" class="v4-form community-admin-form" @submit.prevent="save">
      <label>Название<input v-model="form.title" required maxlength="60"></label>
      <label>Адрес<input v-model="form.slug" :readonly="editingExisting" required pattern="[a-z0-9][a-z0-9\-]{1,39}" placeholder="например, media-club"></label>
      <label>Описание<input v-model="form.summary" maxlength="160"></label>
      <label>Правила<textarea v-model="form.rules" maxlength="500" rows="2" /></label>
      <div class="v4-inline">
        <label>Иконка<select v-model="form.icon"><option v-for="icon in icons" :key="icon.value" :value="icon.value">{{ icon.text }}</option></select></label>
        <label>Акцент<select v-model="form.accent"><option value="lilac">Сиреневый</option><option value="peach">Персиковый</option><option value="sage">Зелёный</option></select></label>
        <label>Позиция<input v-model.number="form.position" type="number" min="0" max="10000" required></label>
      </div>
      <CampusCheckbox v-model="form.enabled">Сообщество доступно в каталоге и чатах</CampusCheckbox>
      <div class="v4-inline"><button class="v4-button primary" :disabled="busy">Сохранить</button><button type="button" class="v4-button" :disabled="busy" @click="form = undefined">Отмена</button></div>
    </form>
    <p v-if="error" class="v4-error">Не удалось загрузить сообщества. <button class="v4-link" @click="refresh()">Повторить</button></p>
    <p v-else-if="status === 'pending'" class="v4-muted">Загружаем…</p>
    <article v-for="item in data" :key="item.slug" class="community-admin-row">
      <div><h3>{{ item.title }} <span class="v4-badge">{{ item.enabled ? 'Открыто' : 'Скрыто' }}</span></h3><p class="v4-muted">{{ item.members }} участ. · {{ item.messages }} сообщений</p></div>
      <button class="v4-button" :disabled="busy" @click="edit(item)">Изменить</button>
    </article>
  </section>
</template>

<style scoped>
.community-admin-form { background: #1f1427; padding: 16px; border-radius: 12px; }
.community-admin-form input[type=number] { width: 90px; }
.community-admin-row { display: flex; justify-content: space-between; gap: 10px; align-items: center; padding: 12px 0; border-top: 1px solid var(--v4-line); }
</style>
