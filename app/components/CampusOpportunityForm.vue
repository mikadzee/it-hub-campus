<script setup lang="ts">
import { projectCovers } from '#shared/project-covers';
import { campusLabels, initiativeStatuses, type CampusCatalog, type CampusOpportunity } from '#shared/opportunities';
const props = withDefaults(defineProps<{ catalog: CampusCatalog; initial?: CampusOpportunity; defaultCategory?: string; manage?: boolean; studio?: boolean; showArchive?: boolean }>(), { showArchive: true });
const emit = defineEmits<{ saved: [id: string]; cancel: [] }>();
const step = ref(0);
const selectedCover = ref('code');
const cover = computed(() => projectCovers.find(item => item.id === selectedCover.value));
const total = computed(() => props.catalog === 'projects' && !props.manage ? 4 : 1);
function moscowInput(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? new Date(date.getTime() + 3 * 3600000).toISOString().slice(0, 16) : '';
}
const form = reactive({
  title: props.initial?.title ?? '', category: props.initial?.category ?? props.defaultCategory ?? '', description: props.initial?.description ?? '',
  city: props.initial?.city ?? '', tags: props.initial?.tags.join(', ') ?? '', place: props.initial?.place ?? '',
  organizer: props.initial?.organizer ?? '', format: props.initial?.format ?? '', openRole: props.initial?.openRole ?? '',
  startsAt: moscowInput(props.initial?.startsAt), deadline: moscowInput(props.initial?.deadline),
  capacity: props.initial?.capacity ?? 0, externalUrl: props.initial?.externalUrl ?? '', status: props.initial?.status ?? '',
  audience: props.initial?.audience ?? '', agenda: props.initial?.agenda ?? '', speakers: props.initial?.speakers ?? '',
  requirements: props.initial?.requirements ?? '', responsibilities: props.initial?.responsibilities ?? '', conditions: props.initial?.conditions ?? '',
  problem: props.initial?.problem ?? '', goals: props.initial?.goals ?? '', github: props.initial?.github ?? '', figma: props.initial?.figma ?? '',
  response: props.initial?.response ?? '', photo: props.initial?.photo ?? '', archived: props.initial?.hidden ?? false,
});
const busy = ref(false);
const error = ref('');
function dateInput(value: string) { return value ? value + '+03:00' : ''; }
async function save() {
  error.value = '';
  if (step.value < total.value - 1) { step.value++; return; }
  if (busy.value) return;
  busy.value = true;
  try {
    const response = await $fetch<{ id: string }>('/api/campus/catalog/' + props.catalog, {
      method: 'POST', body: { ...form, ...(props.studio ? {projectCover:selectedCover.value} : {}), id: props.initial?.id, startsAt: dateInput(form.startsAt), deadline: dateInput(form.deadline) },
    });
    emit('saved', response.id);
  } catch (failure) {
    error.value = (failure as { statusCode?: number }).statusCode === 400 ? 'Проверь обязательные поля, дату и ссылки HTTPS.' : 'Сохранить не удалось. Попробуй ещё раз.';
  } finally { busy.value = false; }
}
</script>
<template>
  <div :class="studio ? 'v9-project-studio' : ''">
  <form class="v4-panel v4-form" :class="{'v9-studio-form':studio}" @submit.prevent="save">
    <h2 v-if="!studio">{{ initial ? 'Редактирование' : 'Создание' }} · {{ campusLabels[catalog] }}</h2>
    <div v-if="studio" class="v9-step-track"><span v-for="(label,index) in ['Основное','Описание','Команда','Публикация']" :key="label" :class="{current:index===step,done:index<step}"><b>{{index<step?'✓':index+1}}</b>{{label}}</span></div>
    <p v-if="total > 1" class="v4-muted">{{ ['Основная информация', 'Описание и материалы', 'Команда и открытая роль', 'Предпросмотр'][step] }} · {{ step + 1 }} из {{ total }}</p>
    <template v-if="total === 1 || step === 0">
      <label>Название<input v-model="form.title" required maxlength="120" placeholder="Например, Campus App"></label>
      <label>Категория<input v-model="form.category" required maxlength="80" placeholder="Например, веб-разработка"></label>
      <div v-if="studio" class="v9-cover-field"><h3>Обложка проекта</h3><p class="v4-muted">Выбери тематическое изображение.</p><div class="v9-project-covers"><button v-for="item in projectCovers" :key="item.id" type="button" :aria-pressed="selectedCover===item.id" @click="selectedCover=item.id"><img :src="item.path" alt="" /><span>{{item.name}}</span></button></div><button type="button" class="v4-link" @click="selectedCover=''">Без фотографии</button></div>
      <label v-if="manage">Кампус<input v-model="form.city" maxlength="120"></label>
    </template>
    <template v-if="total === 1 || step === 1">
      <label>Описание<textarea v-model="form.description" required maxlength="4000" /></label>
      <label v-if="['projects', 'career', 'clubs'].includes(catalog)">Полезная ссылка<input v-model="form.externalUrl" type="url" placeholder="https://"></label>
      <template v-if="catalog === 'projects'">
        <label>Проблема<textarea v-model="form.problem" maxlength="1600" /></label>
        <label>Цели<textarea v-model="form.goals" maxlength="1600" /></label>
        <label>Ссылка на GitHub<input v-model="form.github" type="url" placeholder="https://"></label>
        <label>Ссылка на Figma<input v-model="form.figma" type="url" placeholder="https://"></label>
      </template>
      <label v-if="manage">Фотография<input v-model="form.photo" type="text" placeholder="https://"></label>
    </template>
    <template v-if="catalog === 'projects' && (total === 1 || step === 2)">
      <label>Требования к участнику<textarea v-model="form.requirements" maxlength="1600" /></label>
      <label>Технологии через запятую<input v-model="form.tags" maxlength="300"></label>
      <label>Открытая роль<input v-model="form.openRole" maxlength="120"></label>
      <label>Стадия<input v-model="form.status" placeholder="Например, прототип" maxlength="60"></label>
    </template>
    <template v-if="step === 3">
      <h3>{{ form.title }}</h3><p>{{ form.description }}</p><p>{{ [form.category, form.tags, form.openRole].filter(Boolean).join(' · ') }}</p>
    </template>
    <template v-if="catalog === 'events'">
      <label>Начало по Москве<input v-model="form.startsAt" type="datetime-local" required></label>
      <label>Для кого<textarea v-model="form.audience" maxlength="1000" /></label>
      <label>Программа<textarea v-model="form.agenda" maxlength="2000" /></label>
      <label>Спикеры<input v-model="form.speakers" maxlength="900"></label>
      <label>Место<input v-model="form.place" required></label>
      <label>Количество мест<input v-model.number="form.capacity" type="number" min="0" max="10000"></label>
    </template>
    <template v-if="['events', 'career', 'clubs'].includes(catalog)">
      <label>{{ catalog === 'career' ? 'Компания' : 'Организатор' }}<input v-model="form.organizer"></label>
      <label>Формат<select v-model="form.format"><option value="">Не указан</option><option>Очно</option><option>Удалённо</option><option>Гибрид</option></select></label>
      <label>Срок подачи заявки по Москве<input v-model="form.deadline" type="datetime-local"></label>
    </template>
    <label v-if="['events','clubs','career'].includes(catalog)">Требования<textarea v-model="form.requirements" maxlength="1600" /></label>
    <template v-if="catalog === 'career'">
      <label>Обязанности<textarea v-model="form.responsibilities" maxlength="1800" /></label>
      <label>Условия<textarea v-model="form.conditions" maxlength="1800" /></label>
    </template>
    <template v-if="manage && catalog === 'initiatives'">
      <label>Статус<select v-model="form.status"><option value="">По умолчанию</option><option v-for="status in initiativeStatuses" :key="status">{{ status }}</option></select></label>
      <label>Официальный ответ<textarea v-model="form.response" /></label>
    </template>
    <label v-if="manage && catalog === 'events'">Статус<select v-model="form.status"><option value="">Открыто</option><option>Отменено</option></select></label>
    <label v-if="manage && showArchive" class="v4-inline"><input v-model="form.archived" type="checkbox"> В архиве</label>
    <p v-if="error" class="v4-error" role="alert">{{ error }}</p>
    <div class="v4-inline">
      <button v-if="step" class="v4-button" type="button" @click="step--">Назад</button>
      <button class="v4-button" type="button" @click="emit('cancel')">Закрыть</button>
      <button class="v4-button primary" :disabled="busy">{{ busy ? 'Сохраняем…' : step < total - 1 ? 'Продолжить' : studio ? 'Опубликовать проект' : 'Сохранить' }}</button>
    </div>
  </form>
  <aside v-if="studio" class="v9-studio-preview">
    <h2>Предпросмотр</h2>
    <div class="v9-preview-card"><div class="v9-preview-photo"><img v-if="cover" :src="cover.path" alt="Тематическая обложка"><svg v-else viewBox="0 0 100 80" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 18h56v44H22zM33 42l10-10 10 10 8-8 9 9"/></svg></div><div class="v9-preview-copy"><span class="v4-badge">{{form.category||'Категория'}}</span><h3>{{form.title||'Название проекта'}}</h3><p>{{form.description||'Здесь появится описание твоего проекта.'}}</p><div class="v4-inline"><span v-for="tag in form.tags.split(',').map(t=>t.trim()).filter(Boolean).slice(0,12)" :key="tag" class="v4-badge">{{tag}}</span></div><p v-if="form.openRole"><strong>Открытая роль</strong> · {{form.openRole}}</p><small>{{form.status}}</small></div></div>
    <p class="v4-muted">Так будет выглядеть карточка после публикации.</p>
  </aside>
  </div>
</template>
