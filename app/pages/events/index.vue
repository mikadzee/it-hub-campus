<script setup lang="ts">
import type { events as sampleEvents } from '#shared/campus';
const { data } = await useFetch<Array<typeof sampleEvents[number] & { demo?: boolean }>>('/api/content/events');
const events = computed(() => data.value ?? []);
const { data: session } = await useCampusAccount();
const city = ref(session.value?.account?.city || '');
const cities = computed(() => [...new Set([session.value?.account?.city, ...events.value.map(event => event.city)].filter(Boolean))] as string[]);
const featured = computed(() => events.value.find(event => !event.past && (!city.value || event.city === city.value)));
const { saved, attending, toggle } = useEventLists();
const tab = ref('all');
const period = ref('upcoming');
const query = ref('');
const category = ref('');
const categories = computed(() => [...new Set(events.value.map(event => event.category))]);
const filtersOpen = ref(false);
const searchOpen = ref(false);
const tabs = [{ id: 'all', label: 'Все' }, { id: 'mine', label: 'Мои события' }, { id: 'saved', label: 'Сохранённые' }];
const results = computed(() => events.value.filter(event =>
  (!city.value || event.city === city.value) &&
  (tab.value !== 'mine' || attending.value.includes(event.id)) &&
  (tab.value !== 'saved' || saved.value.includes(event.id)) &&
  (tab.value !== 'all' || event.past === (period.value === 'past')) &&
  (!category.value || category.value === event.category) &&
  [event.title, event.place, event.organizer].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())
));
</script>

<template>
  <div class="campus-page event-board">
    <header class="events-header">
      <div class="campus-row"><h1 class="campus-title">События</h1><button class="campus-button" :aria-expanded="searchOpen" @click="searchOpen = !searchOpen">Поиск</button></div>
      <input v-if="searchOpen" v-model="query" class="campus-input" type="search" aria-label="Поиск событий" placeholder="Название, место или организатор">
      <nav class="tabs" aria-label="Подборки событий">
        <button v-for="item in tabs" :key="item.id" :aria-pressed="tab === item.id" @click="tab = item.id">{{ item.label }}</button>
      </nav>
    </header>
    <NuxtLink v-if="featured && tab === 'all' && period === 'upcoming' && !query.trim() && !category" class="event-feature" :to="'/events/' + featured.id">
      <div><small>{{ featured.category }}<template v-if="featured.demo"> · Демо</template></small><h2>{{ featured.title }}</h2><p>{{ featured.date }} · {{ featured.place }}</p></div><span aria-hidden="true">↗</span>
    </NuxtLink>
    <nav v-if="cities.length" class="event-categories" aria-label="Город события">
      <button class="campus-button" :aria-pressed="!city" @click="city = ''">Все города</button>
      <button v-for="name in cities" :key="name" class="campus-button" :aria-pressed="city === name" @click="city = name">{{ name }}</button>
    </nav>
    <div class="filters">
      <button class="campus-button" :aria-expanded="filtersOpen" @click="filtersOpen = !filtersOpen">Фильтры</button>
      <template v-if="tab === 'all'">
        <button class="campus-button" :aria-pressed="period === 'upcoming'" @click="period = 'upcoming'">Предстоящие</button>
        <button class="campus-button" :aria-pressed="period === 'past'" @click="period = 'past'">Архив</button>
      </template>
    </div>
    <nav v-if="filtersOpen" class="event-categories" aria-label="Категории событий">
      <button class="campus-button" :aria-pressed="!category" @click="category = ''">Все категории</button>
      <button v-for="name in categories" :key="name" class="campus-button" :aria-pressed="category === name" @click="category = name">{{ name }}</button>
    </nav>
    <div class="event-grid" aria-live="polite">
      <article v-for="event in results" :key="event.id" class="campus-panel event">
        <div>
          <NuxtLink :to="'/events/' + event.id"><h2>{{ event.title }}</h2></NuxtLink>
          <p class="event-date"><time>{{ event.date }}</time> · {{ event.time }}</p>
          <p>⌖ {{ event.place }}</p>
          <p>{{ event.organizer }}{{ event.demo ? " · Демо" : "" }}</p>
        </div>
        <div class="cover" aria-hidden="true">{{ event.mark }}</div>
        <button class="bookmark" :aria-pressed="saved.includes(event.id)" :aria-label="'Сохранение события «' + event.title + '»'" @click="toggle('saved', event.id)">{{ saved.includes(event.id) ? '♥' : '♡' }}</button>
      </article>
      <p v-if="!results.length" class="campus-panel">{{ tab === 'saved' ? 'Здесь появятся сохранённые события.' : tab === 'mine' ? 'Здесь появятся события, которые ты добавишь в свой список.' : 'События по этим условиям не найдены.' }}</p>
    </div>
  </div>
</template>

<style scoped lang="less">
.event-board { max-width: 1030px; margin: auto; }
.events-header { background: #e7eaf6; border-radius: 18px; padding: 18px 18px 0; }
.tabs, .filters { display: flex; gap: 8px; overflow-x: auto; }
.tabs { margin-top: 10px; }
.tabs > button { border: 0; border-bottom: 3px solid transparent; color: var(--campus-muted); background: transparent; padding: 10px 6px; cursor: pointer; white-space: nowrap; }
.tabs > button[aria-pressed="true"] { border-color: var(--campus-accent); color: var(--campus-text); }
.filters { margin: 14px 0; padding: 4px; }
.event-categories { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.event-categories button { border-radius: 22px; }
.event-grid { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); }
.event .event-date { color: #484477; font-weight: 850; }
.event { display: grid; position: relative; grid-template-columns: minmax(0, 1fr) clamp(70px, 23vw, 108px); gap: 12px; }
.event h2 { font-size: clamp(17px, 4vw, 23px); line-height: 1.2; margin-bottom: 8px; }
.event p { color: var(--campus-muted); font-size: 13px; margin-top: 5px; }
.cover { display: grid; place-items: center; aspect-ratio: 1; background: #eeebf7; border-radius: 12px; color: #534678; font-size: 34px; }
.bookmark { position: absolute; right: 20px; top: 20px; width: 44px; height: 44px; border-radius: 50%; background: #fffdf6; border: 1px solid #dcd5ec; color: #534678; cursor: pointer; font-size: 22px; }

.event-feature { display: flex; justify-content: space-between; align-items: end; gap: 12px; padding: clamp(14px, 3vw, 25px); margin-block: 12px; border-radius: 15px; color: #33304e; background: repeating-radial-gradient(ellipse at 92% 10%, #765d9822 0 1px, transparent 2px 13px), #eae5f5; }
.event-feature h2 { font-size: clamp(19px, 4vw, 32px); line-height: 1.12; margin-block: 4px; }
.event-feature small { font-weight: 750; }
</style>
