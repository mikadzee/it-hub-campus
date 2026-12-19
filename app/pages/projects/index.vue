<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
const { data: session } = await useCampusAccount();
const { data, status, error, refresh } = await useCatalog('projects');
const { data: activity } = await useCampusActivity();
const route = useRoute();
const query = ref('');
const category = ref('');
const stage = ref('');
const sort = ref('new');
const selectedCampus = useState<string>('selected-campus', () => '');
const city = ref(selectedCampus.value);
watch(selectedCampus, value => { city.value = value; });
const { data: ranking, status: rankingStatus, error: rankingError } = await useProjectRanking(city);
const tab = ref('all');
if (route.query.create === '1') await navigateTo('/projects/create', { replace: true });
const filters = [{ id: 'all', label: 'Все проекты' }, { id: 'open', label: 'Ищут участников' }, { id: 'mine', label: 'Мои проекты' }, { id: 'applied', label: 'Мои заявки' }, { id: 'done', label: 'Завершённые' }];
watch(() => route.query.tab, value => {
  tab.value = filters.find(item => item.id === value)?.id ?? 'all';
}, { immediate: true });
const hasFilter = computed(() => !!(query.value || category.value || stage.value || city.value));
function clearFilters() {
  query.value = '';
  category.value = '';
  stage.value = '';
  city.value = '';
}
const cities = computed(() => [...new Set([selectedCampus.value, ...data.value.map(item => item.city)].filter(Boolean))]);
const categories = computed(() => [...new Set(data.value.map(item => item.category))]);
const stages = computed(() => [...new Set(data.value.map(item => item.status).filter(Boolean))]);
const local = computed(() => data.value.filter(item => !city.value || !item.city || item.city === city.value));
const results = computed(() => local.value.filter(item =>
  (!category.value || item.category === category.value) && (!stage.value || item.status === stage.value)
  && [item.title, item.description, item.openRole, ...item.tags].join(' ').toLowerCase().includes(query.value.toLowerCase().trim())
  && (tab.value === 'all' || (tab.value === 'open' && item.openRole) || (tab.value === 'done' && item.status === 'Завершён')
    || (tab.value === 'mine' && ((!!item.owner && item.owner === session.value?.account?.id) || activity.value.some(record => record.catalog === 'projects' && record.id === item.id && record.status === 'accepted')))
    || (tab.value === 'applied' && activity.value.some(record => record.catalog === 'projects' && record.id === item.id && record.action === 'apply')))
).sort((a,b)=>sort.value==='rating' ? (ranking.value.find(r=>r.project.id===b.id)?.score||0)-(ranking.value.find(r=>r.project.id===a.id)?.score||0) || a.title.localeCompare(b.title,'ru') || a.id.localeCompare(b.id) : 0));
useHead({ title: 'Проекты · IThub Socialnet' });
</script>
<template>
  <header class="v4-head"><div><h1>Проекты</h1><p class="v4-muted">Студенческие команды и открытые роли</p></div>
    <NuxtLink v-if="session?.account" class="v4-button primary" to="/projects/create">Создать проект</NuxtLink><NuxtLink v-else class="v4-button" to="/auth?next=/projects/create">Войти для создания</NuxtLink>
  </header>
  <div style="margin-bottom:24px"><CampusProjectLeaders :items="ranking" :pending="rankingStatus==='pending'" :failed="!!rankingError" /></div>
  <div class="v4-toolbar"><button v-for="item in filters" :key="item.id" class="v4-button" :aria-pressed="item.id === tab" @click="tab = item.id">{{ item.label }}</button></div>
  <div class="v4-toolbar">
    <input v-model="query" type="search" aria-label="Поиск проектов" placeholder="Проект, технология или роль">
    <select v-model="category" aria-label="Направление"><option value="">Все направления</option><option v-for="item in categories" :key="item">{{ item }}</option></select>
    <select v-model="city" aria-label="Город"><option value="">Все города</option><option v-for="item in cities" :key="item">{{ item }}</option></select>
    <select v-model="stage" aria-label="Стадия"><option value="">Все стадии</option><option v-for="item in stages" :key="item">{{ item }}</option></select>
    <select v-model="sort" aria-label="Сортировка"><option value="new">Новые</option><option value="rating">По рейтингу</option></select>
    <button v-if="hasFilter" class="v4-button" @click="clearFilters">Сбросить фильтры</button>
  </div>
  <p v-if="error" class="v4-panel">Проекты недоступны. <button class="v4-button" @click="refresh()">Повторить</button></p>
  <p v-else-if="status === 'pending'" class="v4-panel v4-skeleton">Загружаем проекты…</p>
  <div v-else-if="!results.length" class="v6-project-empty"><SvgIcon icon="icon-folder"/><div><h2>Подходящих проектов пока нет</h2><p class="v4-muted">Попробуй изменить фильтры или создай первый проект.</p></div><button class="v4-button" @click="clearFilters">Сбросить фильтры</button></div>
  <div v-else class="v4-projects">
    <article v-for="item in results" :key="item.id" class="v4-panel v4-project-card" :class="{'v9-project-with-cover':item.photo}">
      <img v-if="item.photo" class="v9-project-list-cover" :src="item.photo" alt="" loading="lazy"><span v-else class="v4-avatar" aria-hidden="true">{{ item.title.slice(0, 1) }}</span>
      <div class="v4-stack">
        <div><div class="v4-inline"><span class="v4-badge">{{ item.status || item.category }}</span><small v-if="item.demo" class="v4-muted">Демо</small></div><h2><NuxtLink :to="'/projects/' + item.id">{{ item.title }}</NuxtLink></h2></div>
        <p>{{ item.description }}</p><p v-if="item.author" class="v4-muted"><NuxtLink v-if="item.owner" :to="'/profile/'+item.owner" class="v4-link">{{item.author}}</NuxtLink><span v-else>{{item.author}}</span>{{ item.city ? ' · ' + item.city : '' }}</p>
        <div class="v4-inline"><span v-for="tag in item.tags" :key="tag" class="v4-badge">{{ tag }}</span></div>
        <p v-if="item.openRole"><strong>Открытая роль</strong> · {{ item.openRole }}</p>
        <NuxtLink class="v4-link" :to="'/projects/' + item.id">О проекте</NuxtLink>
      </div>
    </article>
  </div>
</template>
