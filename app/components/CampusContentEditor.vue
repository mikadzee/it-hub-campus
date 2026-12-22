<script setup lang="ts">
const props = defineProps<{ kind: 'events' | 'ideas' | 'projects'; initial?: Record<string, any>; admin?: boolean; initialCategory?: string }>();
const emit = defineEmits<{ saved: [id: string]; cancel: [] }>();
const initial = props.initial;
const { data: locations } = await useFetch<Record<string, unknown>>('/api/locations');
const { data: discussionCategories } = await useFetch<Array<{ slug: string; title: string; rules: string }>>('/api/ideas/categories', { key: 'editor-discussion-categories', immediate: props.kind === 'ideas' });
const activeCategory = computed(() => discussionCategories.value?.find(category => category.slug === form.categorySlug));
const form = reactive({
  openRole: initial?.openRole ?? '',
  id: initial?.id, city: initial?.city ?? '', categorySlug: initial?.categorySlug ?? props.initialCategory ?? '',
  title: initial?.title ?? '', description: initial?.description ?? '', category: initial?.category ?? '',
  tags: initial?.tags?.join(', ') ?? '', date: initial?.date ?? '', time: initial?.time ?? '',
  place: initial?.place ?? '', organizer: initial?.organizer ?? '', past: initial?.past ?? false,
  hidden: initial?.hidden ?? false,
});
const pending = ref(false);
const error = ref('');
const heading = computed(() => initial?.id ? 'Редактировать' : {
  projects: 'Новый проект', ideas: 'Новое обсуждение', events: 'Новое событие',
}[props.kind]);
async function save() {
  if (pending.value) return;
  if (!form.title.trim() || !form.description.trim()) {
    error.value = 'Заполни название и описание.';
    return;
  }
  pending.value = true;
  error.value = '';
  try {
    const { id } = await $fetch<{ id: string }>('/api/content/' + props.kind, { method: 'POST', body: form });
    emit('saved', id);
  } catch (reason) {
    const failure = reason as { statusCode?: number; data?: { statusMessage?: string } };
    const fieldErrors: Record<string, string> = {
      'Invalid city': 'Выбери город из списка.',
      'Required fields missing': 'Проверь название, описание и категорию.',
      'Discussion category unavailable': 'Эта категория недоступна. Выбери другую.',
      'Event details missing': 'Укажи дату, время, место и организатора.',
    };
    if (failure.statusCode === 401) error.value = 'Сессия истекла. Войди снова, чтобы сохранить.';
    else if (failure.statusCode === 403) error.value = 'У аккаунта нет прав на это действие.';
    else if (failure.statusCode === 404) error.value = 'Публикация больше недоступна.';
    else error.value = fieldErrors[failure.data?.statusMessage ?? ''] || 'Не удалось сохранить. Попробуй ещё раз.';
  } finally { pending.value = false; }
}
</script>

<template>
  <form class="campus-panel campus-list content-editor" @submit.prevent="save">
    <header><h2>{{ heading }}</h2><p v-if="kind === 'projects' && !initial?.id">После публикации проект появится в каталоге и твоём профиле.</p></header>
    <label>Название <input v-model="form.title" class="campus-input" required maxlength="120"></label>
    <label>Описание <textarea v-model="form.description" class="campus-input" rows="4" required maxlength="3000"></textarea></label>
    <fieldset v-if="kind === 'ideas'" class="category-picker">
      <legend>Тема обсуждения</legend>
      <button v-for="category in discussionCategories" :key="category.slug" type="button" class="campus-button"
        :aria-pressed="form.categorySlug === category.slug" @click="form.categorySlug = category.slug">{{ category.title }}</button>
      <p v-if="activeCategory?.rules">{{ activeCategory.rules }}</p>
    </fieldset>
    <label v-else>Категория <input v-model="form.category" class="campus-input" :required="kind === 'events'" maxlength="60" :placeholder="kind === 'projects' ? 'Студенческий проект' : undefined"></label>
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
      <button class="campus-button primary" :disabled="pending || (kind === 'ideas' && !form.id && !form.categorySlug)">{{ pending ? 'Сохраняем…' : initial?.id ? 'Сохранить изменения' : kind === 'projects' ? 'Опубликовать проект' : kind === 'ideas' ? 'Опубликовать тему' : 'Опубликовать событие' }}</button>
    </div>
  </form>
</template>

<style scoped>
.content-editor { background: var(--campus-bg); }
.content-editor header h2 { font-size: 19px; }
.content-editor header p { color: var(--campus-muted); margin-top: 4px; font-size: 13px; }
.content-editor label { display: grid; gap: 5px; font-size: 14px; }
.content-editor label:has(input[type="checkbox"]) { display: flex; align-items: center; }
.content-editor .campus-row { flex-wrap: wrap; }
.content-editor [role="alert"] { color: #e4aeb7; font-size: 13px; }
.category-picker { display: flex; flex-wrap: wrap; gap: 6px; border: 0; padding: 0; margin: 0; }
.category-picker legend { margin-bottom: 6px; }
</style>
