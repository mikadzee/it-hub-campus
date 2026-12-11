<script setup lang="ts">
type Category = { slug: string; title: string; summary: string; icon: string; accent: string; position: number; enabled: number; rules: string };
const { data, error, refresh } = await useFetch<Category[]>('/api/ideas/categories', { query: { manage: 1 } });
const fresh = () => ({ slug: '', title: '', summary: '', icon: 'icon-users', accent: 'sage', position: 50, enabled: true, rules: '' });
const form = reactive(fresh());
const editing = ref(false);
const pending = ref(false);
const result = ref('');
function select(category?: Category) {
  Object.assign(form, category ? { ...category, enabled: Boolean(category.enabled) } : fresh());
  editing.value = !!category;
  result.value = '';
}
async function save() {
  pending.value = true;
  try {
    await $fetch('/api/admin/discussion-categories', { method: 'PUT', body: form });
    await refresh();
    select();
    result.value = 'Категория сохранена.';
  } catch { result.value = 'Категорию не удалось сохранить. Проверьте поля и права доступа.'; }
  finally { pending.value = false; }
}
</script>
<template>
  <section class="campus-section">
    <h2>Категории обсуждений</h2>
    <p v-if="error" role="alert">Категории недоступны.</p>
    <div class="campus-list">
      <button v-for="item in data" :key="item.slug" class="campus-button" @click="select(item)">{{ item.title }}{{ item.enabled ? '' : ' · скрыта' }}</button>
    </div>
    <form class="campus-panel campus-list" @submit.prevent="save">
      <label>Slug <input v-model="form.slug" class="campus-input" pattern="[a-z0-9][a-z0-9-]{1,39}" :readonly="editing" required></label>
      <label>Название <input v-model="form.title" class="campus-input" maxlength="60" required></label>
      <label>Описание <input v-model="form.summary" class="campus-input" maxlength="160"></label>
      <label>Иконка <select v-model="form.icon" class="campus-input"><option value="icon-users">Люди</option><option value="icon-folder">Проект</option><option value="icon-idea">Идея</option><option value="icon-calendar">Календарь</option></select></label>
      <label>Акцент <select v-model="form.accent" class="campus-input"><option value="sage">Зелёный</option><option value="lilac">Сиреневый</option><option value="peach">Персиковый</option></select></label>
      <label>Порядок <input v-model.number="form.position" class="campus-input" type="number" min="0" max="10000" required></label>
      <label>Правила <textarea v-model="form.rules" class="campus-input" maxlength="500" rows="2" /></label>
      <label><input v-model="form.enabled" type="checkbox"> Доступна для новых тем</label>
      <button class="campus-button primary" :disabled="pending">Сохранить категорию</button>
      <button v-if="editing" type="button" class="campus-button" @click="select()">Создать новую</button>
      <p v-if="result" role="status">{{ result }}</p>
    </form>
  </section>
</template>
