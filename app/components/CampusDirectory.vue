<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import { sections } from '#shared/campus';

const props = defineProps<{ section: keyof typeof sections; id?: string }>();
const directory = computed(() => sections[props.section]);
const { data: session } = await useCampusAccount();
const kind = props.section;
const request = useRequestFetch();
type Entry = { id: string; title: string; category: string; description: string; tags: string[]; demo: boolean; owner?: number; author?: string; categorySlug?: string; city?: string; openRole?: string };
const { data: content, refresh } = await useAsyncData('directory-' + kind, async () =>
  kind === 'students'
    ? [...await request<Entry[]>('/api/students'), ...sections.students.items.map(entry => ({ ...entry, demo: true }))]
    : await request<Entry[]>('/api/content/' + kind)
);
const entries = computed(() => content.value ?? []);
const item = computed(() => entries.value.find(entry => entry.id === props.id));
const route = useRoute();
const editing = ref(!props.id && kind !== 'students' && !!session.value?.account && route.query.create === '1');
const editor = ref<{ $el: HTMLElement }>();
watch(editing, async open => {
  if (!open) return;
  await nextTick();
  editor.value?.$el.querySelector('input')?.focus();
});
onMounted(() => { if (editing.value) editor.value?.$el.querySelector('input')?.focus(); });
const canPublish = computed(() => kind !== 'students' && !!session.value?.account);
const canEdit = computed(() => !!item.value && !item.value.demo &&
  (('owner' in item.value && item.value.owner === session.value?.account?.id) || session.value?.account?.role === 'admin'));
async function save(id: string) {
  editing.value = false;
  await refresh();
  if (!props.id) await navigateTo('/' + kind + '/' + id);
}
if (props.id && !item.value) throw createError({ statusCode: 404, statusMessage: 'Entry not found' });
const chatError = ref('');
const openingChat = ref(false);
async function startChat() {
  if (openingChat.value || !item.value) return;
  openingChat.value = true;
  chatError.value = '';
  try {
    const { id } = await $fetch<{ id: number }>('/api/chats', { method: 'POST', body: { peer: Number(item.value.id) } });
    await navigateTo({ path: '/chats', query: { id } });
  } catch {
    chatError.value = 'Не удалось открыть диалог.';
  } finally { openingChat.value = false; }
}
const query = ref('');
const recruiting = ref(false);
watch(() => route.query.q, value => {
  if (kind === 'students') query.value = typeof value === 'string' ? value : '';
}, { immediate: true });
const filter = ref('');
const topicFilter = ref('');
const selectedCity = ref(kind === 'projects' ? session.value?.account?.city || '' : '');
const cities = computed(() => [...new Set(entries.value.flatMap(entry => entry.city ? [entry.city] : []))]);
watch(() => route.query.topic, value => {
  if (kind === 'ideas') topicFilter.value = typeof value === 'string' ? value : '';
}, { immediate: true });
watch(() => route.query.city, value => {
  if (typeof value === 'string') selectedCity.value = value;
}, { immediate: true });
const { data: topics } = await useFetch<Array<{ slug: string; title: string; summary: string; icon: string; accent: string; topics: number; rules: string }>>('/api/ideas/categories', { immediate: kind === 'ideas' });
const itemRules = computed(() => topics.value?.find(topic => topic.slug === item.value?.categorySlug)?.rules);

const categories = computed(() => [...new Set(entries.value.map(entry => entry.category))]);
const results = computed(() => entries.value.filter(entry =>
  (!filter.value || filter.value === entry.category) &&
  (!recruiting.value || Boolean(entry.openRole)) &&
  (!selectedCity.value || entry.city === selectedCity.value) &&
  (!topicFilter.value || topicFilter.value === entry.categorySlug) &&
  [entry.title, entry.category, entry.description, ...entry.tags].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())
));
</script>

<template>
  <article class="campus-page campus-directory" :data-section="section">
    <template v-if="item">
      <NuxtLink :to="'/' + section">← {{ directory.title }}</NuxtLink>
      <div class="campus-panel campus-section campus-list">
        <p class="campus-muted">{{ item.demo ? "Демо · " : "" }}{{ item.category }}</p>
        <h1 class="campus-title">{{ item.title }}</h1>
        <p>{{ item.description }}</p><p>{{ item.tags.join(' · ') }}</p>
        <p v-if="item.openRole" class="open-role">Открытая роль · {{ item.openRole }}</p>
        <button v-if="section === 'students' && !item.demo && session?.account && String(session.account.id) !== item.id"
          class="campus-button primary" :disabled="openingChat" @click="startChat">Написать</button>
        <p v-if="chatError" role="alert">{{ chatError }}</p>
        <p v-if="'author' in item">{{ item.author }}</p>
        <button v-if="canEdit" class="campus-button" @click="editing = !editing">Редактировать</button>
      </div>
      <p v-if="itemRules" class="campus-panel">{{ itemRules }}</p>
      <IdeaDiscussion v-if="section === 'ideas'" :key="item.id" :idea-id="item.id" />
    </template>
    <template v-else>
      <header class="directory-hero">
        <div><h1 class="campus-title">{{ directory.title }}</h1><p class="campus-muted">{{ directory.subtitle }}</p></div>
        <button v-if="canPublish" class="campus-button primary" @click="editing = !editing">{{ section === 'ideas' ? 'Предложить идею' : 'Создать проект' }}</button>
      </header>
      <section v-if="section === 'ideas' && topics?.length" class="topic-shelf" aria-label="Темы обсуждений">
        <button v-for="topic in topics" :key="topic.slug" type="button" class="topic-tile" :data-accent="topic.accent"
          :aria-pressed="topic.slug === topicFilter" @click="topicFilter = topicFilter === topic.slug ? '' : topic.slug; filter = ''">
          <SvgIcon :icon="topic.icon" /><strong>{{ topic.title }}</strong><small>{{ topic.summary }}</small><span>Тем: {{ topic.topics }}</span>
        </button>
      </section>
      <div class="campus-list">
        <input v-model="query" type="search" class="campus-input" aria-label="Поиск по каталогу" placeholder="Поиск по названию или навыку">
        <nav class="category-pills" aria-label="Категории">
          <button :aria-pressed="filter === '' && topicFilter === ''" @click="filter = ''; topicFilter = ''">Все категории</button>
          <button v-for="category in categories" :key="category" :aria-pressed="filter === category" @click="filter = category; topicFilter = ''">{{ category }}</button>
        </nav>
      </div>
      <nav v-if="cities.length || selectedCity" class="category-pills city-filters" aria-label="Город публикации">
        <button :aria-pressed="!selectedCity" @click="selectedCity = ''">Все города</button>
        <button v-for="city in cities" :key="city" :aria-pressed="selectedCity === city" @click="selectedCity = city">{{ city }}</button>
      </nav>
      <button v-if="section === 'projects'" class="campus-button teams-filter" :aria-pressed="recruiting" @click="recruiting = !recruiting">Ищут участников</button>
      <div class="directory-results" aria-live="polite">
        <NuxtLink v-for="entry in results" :key="entry.id" class="directory-item" :to="'/' + section + '/' + entry.id">
          <div class="directory-art" aria-hidden="true"><SvgIcon :icon="section === 'ideas' ? 'icon-idea' : 'icon-folder'" /></div>
          <small class="campus-muted">{{ entry.demo ? "Демо · " : "" }}{{ entry.category }}</small>
          <h2>{{ entry.title }}</h2><p>{{ entry.description }}</p>
          <div v-if="entry.tags.length" class="directory-tags"><span v-for="tag in entry.tags" :key="tag">{{ tag }}</span></div>
          <span v-if="entry.openRole" class="open-role">Ищут: {{ entry.openRole }}</span>
          <span class="directory-open">{{ section === 'ideas' ? 'Открыть обсуждение' : 'Посмотреть проект' }} ↗</span>
        </NuxtLink>
        <p v-if="!results.length" class="campus-panel">По этому запросу ничего не найдено.</p>
      </div>
    </template>
    <CampusContentEditor ref="editor" v-if="editing && section !== 'students'" :kind="section" :initial="item" @saved="save" @cancel="editing = false" />
  </article>
</template>

<style scoped lang="less">
.campus-directory { max-width: 1000px; margin: auto; overflow-wrap: anywhere; }
.directory-hero { display: flex; align-items: end; justify-content: space-between; gap: 14px; flex-wrap: wrap; padding: clamp(16px, 3vw, 25px); border-radius: 18px; background: #e9eddc; }
[data-section="ideas"] .directory-hero { background: #f1e9db; }
.category-pills, .directory-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.category-pills > button { border: 1px solid var(--campus-border); border-radius: 20px; background: var(--campus-surface); padding: 6px 11px; min-height: 38px; font-weight: 750; }
.category-pills > [aria-pressed="true"] { background: #e4ecd9; color: #35523c; border-color: #bdcdb0; }
.directory-results { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); }
[data-section="ideas"] .directory-results { grid-template-columns: 1fr; }
.directory-item { display: grid; gap: 6px; border: 1px solid var(--campus-border); border-radius: 15px; background: var(--campus-surface); padding: 14px; }
.directory-item:hover { border-color: var(--campus-accent); }
[data-section="ideas"] .directory-item { border-radius: 8px 15px 15px 8px; border-inline-start: 4px solid #d7bc96; }
.directory-item > h2 { font-size: 20px; }
.directory-tags > span { padding: 3px 7px; background: #edf0e3; border-radius: 6px; font-size: 12px; }
.directory-open { color: var(--campus-accent); font-size: 13px; font-weight: 800; }

.topic-shelf { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 145px), 1fr)); gap: 8px; margin-top: 12px; }
.topic-tile { text-align: left; min-height: 120px; padding: 10px; display: grid; gap: 3px; align-content: start; border-radius: 12px; border: 1px solid var(--campus-border); background: #e7eddc; color: #2b3c2c; }
.topic-tile[data-accent="lilac"] { background: #ece6f6; color: #463751; }
.topic-tile[data-accent="peach"] { background: #f3e7d8; color: #514133; }
.topic-tile[aria-pressed="true"] { outline: 2px solid currentColor; outline-offset: -2px; }
.topic-tile svg { width: 21px; height: 21px; }
.topic-tile span { font-size: 11px; font-weight: 750; }
.city-filters { margin-bottom: 10px; }
.teams-filter { margin-bottom: 10px; }
.open-role { width: fit-content; padding: 4px 8px; border-radius: 6px; background: #e6eddc; color: #35523c; font-weight: 750; }
</style>
