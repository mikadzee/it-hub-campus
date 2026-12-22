<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import { sections } from '#shared/campus';

const props = defineProps<{ section: keyof typeof sections; id?: string }>();
const directory = computed(() => sections[props.section]);
const { data: session } = await useCampusAccount();
const kind = props.section;
const request = useRequestFetch();
type Entry = { id: string; title: string; category: string; description: string; tags: string[]; demo: boolean; owner?: number; author?: string; categorySlug?: string; city?: string; openRole?: string; replies?: number };
const { data: content, error: contentError, status: contentStatus, refresh } = await useAsyncData<Entry[]>(
  () => 'directory-' + kind + (props.id ? '-' + props.id : ''),
  async () => kind === 'students'
    ? [...await request<Entry[]>('/api/students'), ...sections.students.items.map(entry => ({ ...entry, demo: true }))]
    : await request<Entry[]>('/api/content/' + kind, { query: props.id ? { id: props.id } : undefined }),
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
watch(() => route.query.create, value => {
  if (!props.id && kind !== 'students' && canPublish.value && value === '1') editing.value = true;
});
async function cancelEditor() {
  editing.value = false;
  if (route.query.create === '1') {
    const { create, ...query } = route.query;
    await navigateTo({ path: route.path, query }, { replace: true });
  }
}
async function save(id: string) {
  editing.value = false;
  if (props.id) {
    await refresh();
    return;
  }
  await navigateTo('/' + kind + '/' + id, { replace: route.query.create === '1' });
}
if (props.id && contentError.value) throw contentError.value;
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
const mine = ref(kind === 'projects' && route.query.tab === 'mine');
watch(() => route.query.tab, value => { mine.value = kind === 'projects' && value === 'mine'; });
watch(() => route.query.q, value => {
  if (kind === 'students') query.value = typeof value === 'string' ? value : '';
}, { immediate: true });
const filter = ref('');
const topicFilter = ref('');
const selectedCity = ref(kind === 'projects' && !mine.value ? session.value?.account?.city || '' : '');
const cities = computed(() => [...new Set(entries.value.flatMap(entry => entry.city ? [entry.city] : []))]);
watch(() => route.query.topic, value => {
  if (kind === 'ideas') topicFilter.value = typeof value === 'string' ? value : '';
}, { immediate: true });
watch(() => route.query.city, value => {
  selectedCity.value = typeof value === 'string' ? value : kind === 'projects' && !mine.value ? session.value?.account?.city || '' : '';
}, { immediate: true });
const { data: topics } = await useFetch<Array<{ slug: string; title: string; summary: string; icon: string; accent: string; topics: number; rules: string }>>('/api/ideas/categories', { immediate: kind === 'ideas' });
const topicsBySlug = computed(() => new Map(topics.value?.map(topic => [topic.slug, topic])));
const itemTopic = computed(() => topicsBySlug.value.get(item.value?.categorySlug ?? ''));

const activeTopic = computed(() => topics.value?.find(topic => topic.slug === topicFilter.value));
const topicCounts = computed(() => {
  const counts = new Map<string, number>();
  for (const entry of entries.value) {
    if (!entry.categorySlug || (selectedCity.value && entry.city !== selectedCity.value)) continue;
    counts.set(entry.categorySlug, (counts.get(entry.categorySlug) ?? 0) + 1);
  }
  return counts;
});
function resetIdeas() {
  topicFilter.value = '';
  selectedCity.value = '';
  query.value = '';
}

const categories = computed(() => [...new Set(entries.value.map(entry => entry.category))]);
const results = computed(() => entries.value.filter(entry =>
  (!mine.value || (session.value?.account && entry.owner === session.value.account.id)) &&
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
      <NuxtLink class="campus-back" :to="'/' + section"><SvgIcon icon="icon-arrow-left" class="campus-link-arrow" aria-hidden="true" /> {{ directory.title }}</NuxtLink>
      <section class="campus-board entry-board">
        <header class="campus-board-header">
          <div>
            <p class="entry-meta">{{ [itemTopic?.title || item.category, item.city, item.demo ? 'Демо' : item.author].filter(Boolean).join(' · ') }}</p>
            <h1>{{ item.title }}</h1>
          </div>
        </header>
        <p class="item-description">{{ item.description }}</p>
        <div v-if="item.tags.length" class="directory-tags"><span v-for="tag in item.tags" :key="tag">{{ tag }}</span></div>
        <p v-if="item.openRole" class="open-role">Открытая роль · {{ item.openRole }}</p>
        <div v-if="canEdit || (section === 'students' && !item.demo && session?.account && String(session.account.id) !== item.id)" class="campus-filters">
          <button v-if="section === 'students' && !item.demo && session?.account && String(session.account.id) !== item.id" class="campus-button primary" :disabled="openingChat" @click="startChat">Написать</button>
          <button v-if="canEdit" class="campus-button" :aria-expanded="editing" @click="editing = !editing">Редактировать</button>
        </div>
        <p v-if="chatError" role="alert">{{ chatError }}</p>
        <details v-if="itemTopic?.rules" class="entry-rules"><summary>Правила обсуждения</summary><p>{{ itemTopic.rules }}</p></details>
        <IdeaDiscussion v-if="section === 'ideas'" :key="item.id" :idea-id="item.id" embedded />
      </section>
    </template>
    <template v-else>
      <section class="campus-board directory-board">
        <header class="campus-board-header directory-hero">
          <div>
            <h1 class="campus-title">{{ directory.title }}</h1>
            <p class="campus-muted">{{ directory.subtitle }}</p>
            <button v-if="canPublish" class="campus-button primary" :aria-expanded="editing" @click="editing ? cancelEditor() : (editing = true)">{{ editing ? 'Закрыть форму' : section === 'ideas' ? 'Создать тему' : 'Создать проект' }}</button>
            <NuxtLink v-else-if="section !== 'students'" class="campus-button primary"
            :to="{ path: '/auth', query: { next: section === 'ideas' ? 'idea' : 'project' } }">{{ section === 'ideas' ? 'Войти и начать обсуждение' : 'Войти и создать проект' }}</NuxtLink>
          </div>
          <CampusPhoto v-if="section !== 'students'" :scene="section" />
        </header>
        <CampusContentEditor v-if="editing && section !== 'students'" ref="editor" :kind="section"
          :initial-category="activeTopic?.slug" @saved="save" @cancel="cancelEditor" />
        <div v-if="section === 'ideas'" class="ideas-workspace">
          <nav class="idea-topics" aria-label="Темы обсуждений">
            <button class="topic-tile" type="button" :aria-pressed="!topicFilter" @click="topicFilter = ''">
              <strong>Все темы</strong>
            </button>
            <button v-for="topic in topics" :key="topic.slug" type="button" class="topic-tile"
              :aria-pressed="topic.slug === topicFilter" @click="topicFilter = topic.slug">
              <span class="topic-icon" :data-accent="topic.accent"><SvgIcon :icon="topic.icon" /></span>
              <strong>{{ topic.title }}</strong>
              <span class="topic-count" :aria-label="'Тем: ' + (topicCounts.get(topic.slug) ?? 0)">{{ topicCounts.get(topic.slug) ?? 0 }}</span>
            </button>
          </nav>
          <section class="ideas-board" aria-labelledby="discussion-heading">
            <div class="campus-filters idea-filters">
              <input v-model="query" type="search" class="campus-input campus-filter" aria-label="Поиск обсуждений" placeholder="Поиск по обсуждениям">
              <select v-if="cities.length || selectedCity" v-model="selectedCity" class="campus-input campus-filter" aria-label="Город публикации">
                <option value="">Любой город</option>
                <option v-for="city in cities" :key="city">{{ city }}</option>
              </select>
            </div>
            <header class="ideas-board-heading">
              <div>
                <h2 id="discussion-heading">{{ activeTopic?.title || 'Обсуждения' }}</h2>
                <p v-if="activeTopic?.summary">{{ activeTopic.summary }}</p>
              </div>
              <span v-if="results.length" :aria-label="'Тем: ' + results.length">{{ results.length }}</span>
            </header>
            <div class="idea-threads" aria-live="polite">
              <NuxtLink v-for="entry in results" :key="entry.id" class="idea-thread" :to="'/ideas/' + entry.id">
                <span class="thread-icon" aria-hidden="true"><SvgIcon icon="icon-chat" /></span>
                <div>
                  <h3>{{ entry.title }}</h3>
                  <p class="idea-thread-summary">{{ entry.description }}</p>
                  <p class="idea-thread-meta">{{ [topicsBySlug.get(entry.categorySlug ?? '')?.title || entry.category, entry.city, entry.demo ? 'Демо' : entry.author].filter(Boolean).join(' · ') }}</p>
                </div>
                <span class="idea-replies" :aria-label="'Ответов: ' + (entry.replies ?? 0)"><SvgIcon icon="icon-chat" /> {{ entry.replies ?? 0 }}</span>
              </NuxtLink>
              <p v-if="contentStatus === 'pending'" class="ideas-empty" role="status">Загружаем обсуждения…</p>
              <div v-else-if="contentError" class="ideas-empty" role="alert">
                <p>Не удалось загрузить обсуждения.</p>
                <button type="button" class="campus-button" @click="refresh()">Повторить</button>
              </div>
              <div v-else-if="!results.length" class="ideas-empty">
                <p>{{ query.trim() ? 'По запросу ничего не найдено.' : 'В этой подборке пока нет обсуждений.' }}</p>
                <button v-if="query || topicFilter || selectedCity" type="button" class="campus-button" @click="resetIdeas">Сбросить фильтры</button>
              </div>
            </div>
          </section>
        </div>
        <template v-else>
          <div class="campus-filters project-filters">
            <input v-model="query" type="search" class="campus-input campus-filter" aria-label="Поиск по каталогу" placeholder="Поиск по названию или навыку">
            <select v-if="categories.length" v-model="filter" class="campus-input campus-filter" aria-label="Категория проекта">
              <option value="">Все категории</option>
              <option v-for="category in categories" :key="category">{{ category }}</option>
            </select>
            <select v-if="cities.length || selectedCity" v-model="selectedCity" class="campus-input campus-filter" aria-label="Город проекта">
              <option value="">Любой город</option>
              <option v-if="selectedCity && !cities.includes(selectedCity)">{{ selectedCity }}</option>
              <option v-for="city in cities" :key="city">{{ city }}</option>
            </select>
            <button v-if="section === 'projects'" type="button" class="campus-button" :aria-pressed="recruiting" @click="recruiting = !recruiting">Ищут участников</button>
            <button v-if="section === 'projects' && session?.account" type="button" class="campus-button" :aria-pressed="mine" @click="mine = !mine; if (mine) selectedCity = ''">Мои проекты</button>
          </div>
          <div class="directory-results" aria-live="polite">
            <NuxtLink v-for="entry in results" :key="entry.id" class="directory-item" :to="'/' + section + '/' + entry.id">
              <div class="directory-art" aria-hidden="true"><SvgIcon icon="icon-folder" /></div>
              <small class="campus-muted">{{ entry.demo ? "Демо · " : "" }}{{ entry.category }}</small>
              <h2>{{ entry.title }}</h2><p>{{ entry.description }}</p>
              <div v-if="entry.tags.length" class="directory-tags"><span v-for="tag in entry.tags" :key="tag">{{ tag }}</span></div>
              <span v-if="entry.openRole" class="open-role">Ищут: {{ entry.openRole }}</span>
              <span class="directory-open">Посмотреть проект <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></span>
            </NuxtLink>
            <p v-if="contentError" class="campus-panel" role="alert">Каталог не загрузился. <button @click="refresh()">Повторить</button></p>
            <p v-else-if="!results.length" class="campus-panel">{{ mine && !query ? 'В этой подборке нет твоих проектов. Опубликуй первый или измени фильтры.' : 'По этому запросу ничего не найдено.' }}</p>
          </div>
        </template>
      </section>
    </template>
    <CampusContentEditor ref="editor" v-if="editing && item && section !== 'students'" :kind="section" :initial="item" @saved="save" @cancel="cancelEditor" />
  </article>
</template>

<style scoped lang="less">
.directory-hero { margin-bottom: 20px; }
.directory-hero .campus-button { margin-top: 12px; font-size: 13px; }
.directory-tags { display: flex; flex-wrap: wrap; gap: 6px; }
.directory-tags > span { padding: 3px 7px; background: #272b18; border-radius: 6px; font-size: 12px; }
.directory-results { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); margin-top: 15px; }
.directory-item { display: grid; gap: 6px; border: 1px solid var(--campus-border); border-radius: 15px; background: var(--campus-surface); padding: 14px; }
.directory-item:hover { border-color: var(--campus-accent); }
.directory-item > h2 { font-size: 19px; line-height: 1.25; }
.directory-item > p { font-size: 14px; }
.directory-open { color: var(--campus-accent); font-size: 13px; font-weight: 800; }
.open-role { width: fit-content; padding: 4px 8px; border-radius: 6px; background: #252d19; color: #beddc5; font-size: 13px; font-weight: 750; }

.entry-board { display: grid; gap: 14px; }
.entry-board .entry-meta { margin: 0 0 6px; font-size: 12px; }
.item-description { max-width: 72ch; font-size: 15px; line-height: 1.65; white-space: pre-wrap; }
.entry-rules { color: var(--campus-muted); font-size: 13px; }
.entry-rules > p { margin-top: 7px; white-space: pre-wrap; }
.idea-topics { display: flex; flex-wrap: wrap; gap: 6px; padding-block: 4px 13px; border-bottom: 1px solid var(--campus-border); }
.topic-tile {
  display: inline-flex; gap: 6px; align-items: center; min-height: 38px; padding: 5px 10px;
  border: 1px solid var(--campus-border); border-radius: 9px; color: var(--campus-text); text-align: left;
  &:hover, &[aria-pressed="true"] { border-color: #3f6a49; background: #1a2a18; color: #bde2cd; }
  & strong { font-size: 12px; }
}
.topic-icon { display: grid; place-items: center; width: 21px; height: 21px; border-radius: 5px; background: #232c19; color: #beddc5; }
.topic-icon[data-accent="lilac"] { background: #1d162a; color: #ccb9dc; }
.topic-icon[data-accent="peach"] { background: #2e2417; color: #e2ceb8; }
.topic-icon svg { width: 13px; height: 13px; }
.topic-count { color: var(--campus-muted); font-size: 11px; }
.idea-filters { margin-block: 14px; }
.ideas-board-heading {
  display: flex; justify-content: space-between; align-items: baseline; gap: 10px;
  padding-block: 9px 12px; border-bottom: 1px solid var(--campus-border);
  & h2 { font-size: 17px; letter-spacing: -.025em; }
  & p, & > span { margin-top: 4px; color: var(--campus-muted); font-size: 12px; }
}
.idea-thread {
  display: grid; grid-template-columns: 35px minmax(0, 1fr) auto; gap: 11px; align-items: start; padding: 14px 5px;
  & + .idea-thread { border-top: 1px solid var(--campus-border); }
  &:hover { background: #1d2716; }
  &:hover h3 { color: var(--campus-accent); }
  &:focus-visible { outline-offset: -2px; }
  & h3 { margin-bottom: 3px; font-size: 16px; line-height: 1.3; letter-spacing: -.02em; }
}
.thread-icon { display: grid; place-items: center; width: 35px; height: 35px; border-radius: 9px; background: #202917; color: var(--campus-accent); }
.thread-icon svg, .idea-replies svg { height: 16px; width: 16px; }
.idea-thread-meta { margin-top: 5px; color: var(--campus-muted); font-size: 11px; }
.idea-thread-summary { color: var(--campus-muted); font-size: 13px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.idea-replies { display: inline-flex; gap: 5px; align-items: center; padding-top: 2px; color: var(--campus-accent); font-size: 12px; }
.ideas-empty { display: grid; justify-items: start; gap: 10px; padding-block: 16px; color: var(--campus-muted); font-size: 14px; }
@media (max-width: 440px) {
  .idea-filters > input, .project-filters > input { flex-basis: 100%; }
}
</style>
