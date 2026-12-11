<script setup lang="ts">
const props = defineProps<{ kind: 'events' | 'ideas' | 'projects'; initial?: Record<string, any>; admin?: boolean }>();
const emit = defineEmits<{ saved: [id: string]; cancel: [] }>();
const initial = props.initial;
const { data: locations } = await useFetch<Record<string, unknown>>('/api/locations');
const { data: discussionCategories } = await useFetch<Array<{ slug: string; title: string; rules: string }>>('/api/ideas/categories', { immediate: props.kind === 'ideas' });
const activeCategory = computed(() => discussionCategories.value?.find(category => category.slug === form.categorySlug));
const form = reactive({
  openRole: initial?.openRole ?? '',
  id: initial?.id, city: initial?.city ?? '', categorySlug: initial?.categorySlug ?? '',
  title: initial?.title ?? '', description: initial?.description ?? '', category: initial?.category ?? '',
  tags: initial?.tags?.join(', ') ?? '', date: initial?.date ?? '', time: initial?.time ?? '',
  place: initial?.place ?? '', organizer: initial?.organizer ?? '', past: initial?.past ?? false,
  hidden: initial?.hidden ?? false,
});
const pending = ref(false);
const error = ref('');
async function save() {
  if (pending.value) return;
  pending.value = true;
  error.value = '';
  try {
    const { id } = await $fetch('/api/content/' + props.kind, { method: 'POST', body: form });
    emit('saved', id);
  } catch {
    error.value = 'Не удалось сохранить публикацию. Проверьте поля и права доступа.';
  } finally { pending.value = false; }
}
</script>

<template>
  <form class="campus-panel campus-list" @submit.prevent="save">
    <label>Название <input v-model="form.title" class="campus-input" required maxlength="120"></label>
    <label>Описание <textarea v-model="form.description" class="campus-input" rows="4" required maxlength="3000"></textarea></label>
    <fieldset v-if="kind === 'ideas'" class="category-picker">
      <legend>Тема обсуждения</legend>
      <button v-for="category in discussionCategories" :key="category.slug" type="button" class="campus-button"
        :aria-pressed="form.categorySlug === category.slug" @click="form.categorySlug = category.slug">{{ category.title }}</button>
      <p v-if="activeCategory?.rules">{{ activeCategory.rules }}</p>
    </fieldset>
    <label v-else>Категория <input v-model="form.category" class="campus-input" required maxlength="60"></label>
    <label>Город <select v-model="form.city" class="campus-input">
      <option value="">{{ form.id ? 'Без нового города' : 'Из моего профиля' }}</option>
      <option v-for="name in Object.keys(locations ?? {})" :key="name">{{ name }}</option>
    </select></label>
    <template v-if="kind === 'events'">
      <label>Дата <input v-model="form.date" class="campus-input" required maxlength="80"></label>
      <label>Время <input v-model="form.time" class="campus-input" required maxlength="80"></label>
      <label>Место <input v-model="form.place" class="campus-input" required maxlength="140"></label>
      <label>Организатор <input v-model="form.organizer" class="campus-input" required maxlength="140"></label>
      <label><input v-model="form.past" type="checkbox"> Завершилось</label>
    </template>
    <label v-else>Навыки или темы через запятую <input v-model="form.tags" class="campus-input" maxlength="200"></label>
    <label v-if="kind === 'projects'">Открытая роль <input v-model="form.openRole" class="campus-input" maxlength="100" placeholder="Например, frontend-разработчик"></label>
    <label v-if="admin"><input v-model="form.hidden" type="checkbox"> Скрыто в каталоге</label>
    <p v-if="error" role="alert">{{ error }}</p>
    <div class="campus-row">
      <button type="button" class="campus-button" @click="emit('cancel')">Отмена</button>
      <button class="campus-button primary" :disabled="pending || (kind === 'ideas' && !form.id && !form.categorySlug)">Сохранить</button>
    </div>
  </form>
</template>

<style scoped>
.category-picker { display: flex; flex-wrap: wrap; gap: 6px; border: 0; padding: 0; margin: 0; }
.category-picker legend { margin-bottom: 6px; }
</style>
