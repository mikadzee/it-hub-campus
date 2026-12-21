<script setup lang="ts">
import { initiativeStatuses } from '#shared/opportunities';
const { data, status, error, refresh } = await useCatalog('initiatives');
const { data: session } = await useCampusAccount();
const { data: activity } = await useCampusActivity();
const { busy, change, message } = useCampusAction();
const selectedCampus = useState<string>('selected-campus', () => '');
const city = ref(selectedCampus.value);
watch(selectedCampus, value => { city.value = value; });
const route = useRoute();
const query = ref('');
const mine = ref(false);
watch(() => route.query.tab, value => { mine.value = value === 'mine'; }, { immediate: true });
const category = ref(typeof route.query.category === 'string' ? route.query.category : '');
const phase = ref('');
const roadmap = ref(false);
const editing = ref(!!route.query.category && !!session.value?.account);
const categories = computed(() => [...new Set([category.value,...data.value.map(item => item.category)].filter(Boolean))]);
const cities = computed(() => [...new Set([selectedCampus.value, ...data.value.map(item => item.city)].filter(Boolean))]);
const local = computed(() => data.value.filter(item => !city.value || !item.city || item.city === city.value));
const results = computed(() => local.value.filter(item =>
  (!mine.value || (!!item.owner && item.owner === session.value?.account?.id)) && (!category.value || item.category === category.value) && (!phase.value || item.status === phase.value)
  && [item.title, item.description].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())));
const voted = (id: string) => activity.value.some(item => item.catalog === 'initiatives' && item.id === id && item.action === 'vote');
const stages = [
  { title: 'Рассмотрение', statuses: ['На модерации', 'Опубликована', 'На рассмотрении'] },
  { title: 'Запланировано', statuses: ['Принята', 'Запланирована', 'В реализации'] },
  { title: 'Реализовано', statuses: ['Реализована'] },
];
async function vote(id: string) { if (await change('initiatives', id, 'vote', !voted(id))) await refresh(); }
useHead({ title: 'Идеи студентов · IThub Socialnet' });
</script>
<template>
  <header class="v4-head"><div><h1>Идеи студентов</h1><p class="v4-muted">Предложения по улучшению жизни кампуса</p></div>
    <button v-if="session?.account" class="v4-button primary" @click="editing = !editing">Предложить идею</button><NuxtLink v-else class="v4-button" to="/auth?next=/ideas">Войти для подачи</NuxtLink>
  </header>
  <div v-if="editing" style="margin-bottom:16px"><CampusOpportunityForm catalog="initiatives" :default-category="category" @cancel="editing = false" @saved="id => navigateTo('/ideas/' + id)" /></div>
  <div class="v4-toolbar">
    <button class="v4-button" :aria-pressed="!roadmap && !mine" @click="roadmap = false; mine = false">Все идеи</button><button class="v4-button" :aria-pressed="roadmap" @click="roadmap = true; mine = false; phase = ''">Дорожная карта</button>
    <button v-if="session?.account" class="v4-button" :aria-pressed="mine" @click="mine = !mine; roadmap = false">Мои идеи</button>
    <input v-model="query" type="search" aria-label="Поиск идей" placeholder="Поиск идей">
    <select v-model="category" aria-label="Категория"><option value="">Все категории</option><option v-for="item in categories" :key="item">{{ item }}</option></select>
    <select v-model="city" aria-label="Город"><option value="">Все города</option><option v-for="item in cities" :key="item">{{ item }}</option></select>
    <select v-if="!roadmap" v-model="phase" aria-label="Статус"><option value="">Все статусы</option><option v-for="item in initiativeStatuses" :key="item">{{ item }}</option></select>
    <button v-if="query || category || city || phase" class="v4-button" @click="query = ''; category = ''; city = ''; phase = ''">Сбросить фильтры</button>
  </div>
  <p v-if="message" class="v4-error" role="alert">{{ message }}</p>
  <p v-if="error" class="v4-panel">Инициативы недоступны. <button class="v4-button" @click="refresh()">Повторить</button></p>
  <p v-else-if="status === 'pending'" class="v4-panel v4-skeleton">Загружаем предложения…</p>
  <div v-else-if="roadmap" class="v4-roadmap">
    <section v-for="stage in stages" :key="stage.title" class="v4-panel v4-stack">
      <h2>{{ stage.title }}</h2>
      <NuxtLink v-for="item in results.filter(item => stage.statuses.includes(item.status ?? ''))" :key="item.id" class="v4-link" :to="'/ideas/' + item.id">{{ item.title }}{{ item.demo ? ' · Демо' : '' }}</NuxtLink>
      <p v-if="!results.some(item => stage.statuses.includes(item.status ?? ''))" class="v4-muted">Пока пусто.</p>
    </section>
  </div>
  <div v-else class="v4-columns">
    <section class="v4-stack">
      <p v-if="!results.length" class="v4-panel">{{ mine ? 'Ты пока не предлагал идей по этим условиям.' : 'Подходящих предложений пока нет.' }}</p>
      <article v-for="item in results" :key="item.id" class="v4-panel idea-list-entry">
        <header><h2><NuxtLink :to="'/ideas/' + item.id">{{ item.title }}</NuxtLink></h2><span v-if="item.status" class="v4-badge">{{ item.status }}</span></header>
        <p>{{ item.description }}</p>
        <footer>
          <CampusIdeaLike :pressed="voted(item.id)" :count="item.support ?? 0"
            :disabled="busy || ['На модерации', 'Отклонена'].includes(item.status ?? '')" @toggle="vote(item.id)" />
          <small class="v4-muted">{{ [item.category, item.author, item.city, item.demo ? 'Демо' : ''].filter(Boolean).join(' · ') }}</small>
        </footer>
      </article>
    </section>
    <aside class="v4-panel v4-stack"><h2>Как рассматривают идеи</h2><p>Предложение проходит модерацию. После публикации студенты могут его поддержать. Решение и официальный ответ появляются в карточке инициативы.</p><p v-for="stage in stages" :key="stage.title">{{ stage.title }} · {{ local.filter(item => stage.statuses.includes(item.status ?? '')).length }}</p></aside>
  </div>
</template>


<style scoped>
.idea-list-entry { display: grid; gap: 13px; padding: clamp(16px, 2vw, 23px); overflow-wrap: anywhere; }
.idea-list-entry header, .idea-list-entry footer { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.idea-list-entry header { justify-content: space-between; }
.idea-list-entry h2 { font-size: clamp(18px, 2vw, 22px); }
.idea-list-entry footer { border-top: 1px solid var(--v4-line); padding-top: 12px; }
</style>
