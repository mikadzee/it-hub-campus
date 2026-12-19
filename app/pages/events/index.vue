<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import { canOrganizeEvents } from '#shared/campus-roles';
const { data: session } = await useCampusAccount();
const { data, error, status, refresh } = await useCatalog('events');
const { data: activity } = await useCampusActivity();
const { busy, message, change } = useCampusAction();
const selectedCampus = useState<string>('selected-campus', () => '');
const city = ref(selectedCampus.value);
watch(selectedCampus, value => { city.value = value; });
const query = ref('');
const category = ref('');
const format = ref('');
const date = ref('');
const route = useRoute();
const tab = ref('upcoming');
const view = ref('grid');
const filters = ref<HTMLDialogElement>();
const tabs = [{ id:'upcoming', label:'Предстоящие' }, { id:'mine', label:'Мои мероприятия' }, { id:'past', label:'Прошедшие' }, { id:'saved', label:'Сохранённые' }];
watch(() => [route.query.tab, route.query.view], ([requestedTab, requestedView]) => {
  tab.value = tabs.find(item => item.id === requestedTab)?.id ?? 'upcoming';
  view.value = requestedView === 'calendar' || requestedView === 'list' ? requestedView : 'grid';
}, { immediate: true });
function clearFilters() {
  query.value = '';
  category.value = '';
  format.value = '';
  date.value = '';
  city.value = '';
}
const cities = computed(() => [...new Set([selectedCampus.value, ...data.value.map(item => item.city)].filter(Boolean))]);
const categories = computed(() => [...new Set(data.value.map(item => item.category))]);
const formats = computed(() => [...new Set(data.value.map(item => item.format).filter(Boolean))]);
const has = (id: string, action: string) => activity.value.some(item => item.catalog === 'events' && item.id === id && item.action === action);
const results = computed(() => data.value.filter(item =>
  (!city.value || !item.city || item.city === city.value)
  && (!category.value || item.category === category.value)
  && (!format.value || item.format === format.value)
  && (!date.value || (item.startsAt && new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date(item.startsAt)) === date.value))
  && [item.title, item.category, item.place].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())
  && (tab.value === 'mine' ? has(item.id, 'register') : tab.value === 'saved' ? has(item.id, 'bookmark') : tab.value === 'past' ? item.past : !item.past)
).sort((a, b) => tab.value === 'past'
  ? (b.startsAt ?? '').localeCompare(a.startsAt ?? '')
  : (a.startsAt ?? '9999').localeCompare(b.startsAt ?? '9999')));
const featured = computed(()=>[...results.value].filter(item=>!item.demo&&!item.past).sort((a,b)=>(b.participants||0)-(a.participants||0)).slice(0,3));
const filtered = computed(() => !!(query.value || category.value || format.value || date.value || city.value));
useHead({ title: 'Мероприятия · IThub Socialnet' });
</script>
<template>
  <header class="v4-head"><div><h1>Мероприятия</h1><p class="v4-muted">Воркшопы, соревнования и встречи кампуса</p></div><NuxtLink v-if="canOrganizeEvents(session?.account?.role)" to="/events/manage" class="v4-button primary"><CampusGlyph name="calendar-plus" /> Управление мероприятиями</NuxtLink></header>
  <section v-if="tab==='upcoming'" class="v11-events-feature">
    <article class="v11-events-hero" :style="featured[0]?.photo?{'--event-photo':`url(${JSON.stringify(featured[0].photo)})`}:undefined"><div><span class="v11-events-kicker">{{featured[0]?'В центре внимания':'Афиша кампуса'}}</span><h2>{{featured[0]?.title||'Встречаемся вне пар'}}</h2><p>{{featured[0]?[campusDate(featured[0].startsAt)||featured[0].date,featured[0].place].filter(Boolean).join(' · '):'Воркшопы, новые знакомства и возможности для студентов.'}}</p><NuxtLink v-if="featured[0]" :to="'/events/'+featured[0].id" class="v4-button">Подробнее</NuxtLink><a v-else href="#event-catalog" class="v4-button">Смотреть афишу ↓</a></div><CampusGlyph name="calendar-plus" /></article>
    <aside class="v11-event-top"><h2>Топ мероприятий</h2><p class="v4-muted">По числу записавшихся студентов</p><NuxtLink v-for="(item,index) in featured" :key="item.id" :to="'/events/'+item.id"><b>{{String(index+1).padStart(2,'0')}}</b><div><strong>{{item.title}}</strong><small>{{campusDate(item.startsAt)||item.date}} · {{item.participants||0}} участ.</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><p v-if="!featured.length" class="v11-event-empty">Когда появятся ближайшие события, здесь будет их рейтинг.</p></aside>
  </section>
  <div id="event-catalog" class="v4-toolbar">
    <button v-for="item in tabs" :key="item.id" class="v4-button" :aria-pressed="tab === item.id" @click="tab = item.id">{{ item.label }}</button>
  </div>
  <div class="v4-toolbar">
    <input v-model="query" type="search" aria-label="Поиск мероприятий" placeholder="Поиск мероприятий">
    <button class="v4-button v4-mobile-filter" @click="filters?.showModal()">Фильтры</button>
    <select class="v4-desktop-filter" v-model="category" aria-label="Категория"><option value="">Все категории</option><option v-for="item in categories" :key="item">{{ item }}</option></select>
    <select class="v4-desktop-filter" v-model="city" aria-label="Город"><option value="">Все города</option><option v-for="item in cities" :key="item">{{ item }}</option></select>
    <select class="v4-desktop-filter" v-model="format" aria-label="Формат"><option value="">Все форматы</option><option v-for="item in formats" :key="item">{{ item }}</option></select>
    <input class="v4-desktop-filter" v-model="date" type="date" aria-label="Дата">
    <button v-if="filtered" class="v4-button" @click="clearFilters">Сбросить фильтры</button>
    <button class="v4-button" :aria-pressed="view === 'grid'" @click="view = 'grid'">Сетка</button>
    <button class="v4-button" :aria-pressed="view === 'list'" @click="view = 'list'">Список</button>
    <button class="v4-button" :aria-pressed="view === 'calendar'" @click="view = 'calendar'">Календарь</button>
  </div>
  <dialog ref="filters" class="v4-filter-sheet" aria-labelledby="event-filter-title">
    <form method="dialog" class="v4-form">
      <h2 id="event-filter-title">Фильтры мероприятий</h2>
      <label>Категория<select v-model="category"><option value="">Все категории</option><option v-for="item in categories" :key="item">{{ item }}</option></select></label>
      <label>Город<select v-model="city"><option value="">Все города</option><option v-for="item in cities" :key="item">{{ item }}</option></select></label>
      <label>Формат<select v-model="format"><option value="">Все форматы</option><option v-for="item in formats" :key="item">{{ item }}</option></select></label>
      <label>Дата<input v-model="date" type="date"></label>
      <button class="v4-button primary">Показать мероприятия</button>
    </form>
  </dialog>
  <p v-if="message" class="v4-error" role="alert">{{ message }}</p>
  <p v-if="error" class="v4-panel">Каталог недоступен. <button class="v4-button" @click="refresh()">Повторить</button></p>
  <div v-else-if="status === 'pending'" class="v4-event-grid" aria-label="Загружаем мероприятия"><div v-for="number in 3" :key="number" class="v4-panel v4-skeleton"></div></div>
  <p v-else-if="!results.length" class="v4-panel">{{ filtered ? 'Мероприятий по этим условиям пока нет.' : tab === 'saved' ? 'Здесь появятся сохранённые мероприятия.' : tab === 'mine' ? 'Здесь появятся мероприятия, на которые ты записался.' : 'Мероприятий по этим условиям пока нет.' }}</p>
  <CampusCalendar v-else-if="view === 'calendar'" :events="results" />
  <div v-else-if="view === 'list'" class="v4-stack">
    <article v-for="item in results" :key="item.id" class="v4-panel v4-row">
      <span class="v4-badge">{{ item.category }}</span>
      <div><h2><NuxtLink :to="'/events/' + item.id">{{ item.title }}</NuxtLink></h2><p class="v4-muted">{{ [campusDate(item.startsAt) || item.date, item.time, item.place, item.demo ? 'Демо' : ''].filter(Boolean).join(' · ') }}</p></div>
      <button class="v4-button" :aria-pressed="has(item.id, 'bookmark')" :disabled="busy" @click="change('events', item.id, 'bookmark', !has(item.id, 'bookmark'))">{{ has(item.id, 'bookmark') ? 'Сохранено' : 'Сохранить' }}</button>
    </article>
  </div>
  <div v-else class="v4-event-grid"><CampusEventCard v-for="item in results" :key="item.id" :item="item" :saved="has(item.id, 'bookmark')" :busy="busy" @bookmark="change('events', item.id, 'bookmark', !has(item.id, 'bookmark'))" /></div>
</template>
