<script setup lang="ts">
type Post = { id: number; body: string; author: string; createdAt: string; reactions: number; reacted: number; comments: number };
type CatalogPost = { id: string; title: string; description: string; author?: string; category: string; demo?: boolean; date?: string; past?: boolean; city?: string };
type Comment = { id: number; author: string; body: string };

const route = useRoute();
const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const request = useRequestFetch();
const [feed, projects, ideas, events] = await Promise.all([
  useAsyncData('social-feed', () => account.value ? request<Post[]>('/api/social/feed') : Promise.resolve([])),
  useFetch<CatalogPost[]>('/api/content/projects'),
  useFetch<CatalogPost[]>('/api/content/ideas'),
  useFetch<CatalogPost[]>('/api/content/events'),
]);
const posts = ref<Post[]>([...(feed.data.value ?? [])]);
watch(feed.data, entries => { posts.value = [...(entries ?? [])]; });
watch(() => account.value?.id, () => { void feed.refresh(); });
const categories = [
  { label: 'Вся лента', id: 'all' },
  { label: 'Проекты', id: 'projects' },
  { label: 'Идеи', id: 'ideas' },
  { label: 'События', id: 'events' },
];
const category = ref('all');
const directory = computed(() => [
  ...projects.data.value?.slice(0, 3).map(item => ({ ...item, section: 'projects', label: 'Проект' })) ?? [],
  ...ideas.data.value?.slice(0, 3).map(item => ({ ...item, section: 'ideas', label: 'Идея' })) ?? [],
  ...events.data.value?.slice(0, 3).map(item => ({ ...item, section: 'events', label: 'Событие' })) ?? [],
].filter(item => category.value === 'all' || category.value === item.section));
const spotlight = computed(() => [
  ...(projects.data.value ?? []).slice(0, 1).map(item => ({ ...item, section: 'projects', label: 'Проект' })),
  ...(ideas.data.value ?? []).slice(0, 1).map(item => ({ ...item, section: 'ideas', label: 'Идея' })),
]);
const upcoming = computed(() => (events.data.value ?? []).filter(event => !event.past && (!account.value?.city || event.city === account.value.city)).slice(0, 3));
const showComposer = ref(false);
const draft = ref('');
const composer = ref<HTMLTextAreaElement>();
const posting = ref(false);
const loadingMore = ref(false);
const lastBatch = ref(posts.value.length);
watch(feed.data, items => { lastBatch.value = items?.length ?? 0; });
const error = ref('');
const busy = reactive(new Set<number>());
const date = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });

async function openComposer() {
  if (!account.value) return navigateTo('/auth');
  category.value = 'all';
  showComposer.value = true;
  await nextTick();
  composer.value?.focus();
}
onMounted(() => { if (route.query.compose === '1') void openComposer(); });
watch(() => route.query.compose, value => { if (value === '1') void openComposer(); });

async function publish() {
  if (!draft.value.trim() || posting.value) return;
  posting.value = true;
  error.value = '';
  try {
    await $fetch('/api/social/feed', { method: 'POST', body: { body: draft.value } });
    draft.value = '';
    showComposer.value = false;
    await feed.refresh();
    if (route.query.compose) await navigateTo('/', { replace: true });
  } catch {
    error.value = 'Не удалось опубликовать запись. Черновик сохранён в форме.';
  } finally { posting.value = false; }
}

async function morePosts() {
  const before = posts.value.at(-1)?.id;
  if (!before || loadingMore.value) return;
  loadingMore.value = true;
  error.value = '';
  try {
    const next = await $fetch<Post[]>('/api/social/feed', { query: { before } });
    posts.value.push(...next);
    lastBatch.value = next.length;
  } catch { error.value = 'Не удалось загрузить предыдущие записи.'; }
  finally { loadingMore.value = false; }
}

async function react(post: Post) {
  if (busy.has(post.id)) return;
  busy.add(post.id);
  error.value = '';
  const active = !post.reacted;
  try {
    const result = await $fetch<{ reactions: number }>(`/api/social/${post.id}/reaction`, { method: 'PUT', body: { active } });
    post.reactions = result.reactions;
    post.reacted = Number(active);
  } catch { error.value = 'Не удалось сохранить реакцию.'; }
  finally { busy.delete(post.id); }
}

const selected = ref<Post>();
const comments = ref<Comment[]>([]);
const comment = ref('');
const commentError = ref('');
const commentLoading = ref(false);
const commenting = ref(false);
async function openComments(post: Post) {
  if (selected.value?.id === post.id) { selected.value = undefined; return; }
  selected.value = post;
  comments.value = [];
  comment.value = '';
  commentError.value = '';
  commentLoading.value = true;
  try {
    const items = await $fetch<Comment[]>(`/api/social/${post.id}/comments`);
    if (selected.value?.id === post.id) comments.value = items;
  } catch {
    if (selected.value?.id === post.id) commentError.value = 'Не удалось загрузить комментарии.';
  } finally { if (selected.value?.id === post.id) commentLoading.value = false; }
}
async function sendComment(post: Post) {
  if (commenting.value || !comment.value.trim()) return;
  commenting.value = true;
  commentError.value = '';
  try {
    await $fetch(`/api/social/${post.id}/comments`, { method: 'POST', body: { body: comment.value } });
    post.comments++;
    if (selected.value?.id === post.id) {
      comment.value = '';
      comments.value = await $fetch<Comment[]>(`/api/social/${post.id}/comments`);
    }
  } catch { commentError.value = 'Не удалось обновить комментарии.'; }
  finally { commenting.value = false; }
}
async function closeComposer() {
  showComposer.value = false;
  if (route.query.compose) await navigateTo('/', { replace: true });
}
useHead({ title: 'Лента · ITHub Socialnet' });
</script>

<template>
  <div class="feed-layout">
  <div class="social-feed">
    <section class="desktop-discover" aria-label="Обзор кампуса">
      <div class="desktop-hero">
        <div class="hero-map" aria-hidden="true">
          <div class="map-orbit"></div><span class="map-node map-project">Проекты</span>
          <span class="map-node map-people">Люди</span><span class="map-node map-ideas">Идеи</span>
          <span class="map-campus">ITHub</span>
        </div>
        <div class="hero-content">
          <h1>Жизнь кампуса</h1>
          <p>Познакомься со студентами, найди команду или предложи свою идею.</p>
          <NuxtLink to="/students">Найти людей <span aria-hidden="true">↗</span></NuxtLink>
        </div>
      </div>
      <section v-if="spotlight.length" class="spotlight">
        <h2>Проекты и идеи студентов</h2>
        <div class="spotlight-grid">
          <NuxtLink v-for="item in spotlight" :key="item.id" class="spotlight-card" :class="item.section" :to="'/' + item.section + '/' + item.id">
            <div class="spotlight-art" aria-hidden="true"><i></i><i></i><span>{{ item.label }}</span><b>↗</b></div>
            <div class="spotlight-copy">
              <small>{{ item.label }}<template v-if="item.demo"> · Демо</template></small>
              <strong>{{ item.title }}</strong>
              <span>{{ item.description }}</span>
            </div>
          </NuxtLink>
        </div>
      </section>
    </section>
    <header class="feed-heading">
      <h1 class="mobile-feed-title">Лента</h1><h2 class="desktop-feed-title">Лента</h2>
      <button class="feed-create" type="button" @click="openComposer">＋ <span>Написать</span></button>
    </header>
    <div class="feed-filters" aria-label="Фильтр ленты">
      <button v-for="tab in categories" :key="tab.id" :aria-pressed="category === tab.id" @click="category = tab.id">{{ tab.label }}</button>
    </div>

    <form v-if="showComposer && account" class="feed-composer" @submit.prevent="publish">
      <label for="post-body">Новая публикация</label>
      <textarea id="post-body" ref="composer" v-model="draft" rows="4" maxlength="2000" required placeholder="О чём хочешь рассказать?" />
      <div>
        <button type="button" class="campus-button" @click="closeComposer">Закрыть</button>
        <button class="campus-button primary" :disabled="posting || !draft.trim()">{{ posting ? 'Публикуем…' : 'Опубликовать' }}</button>
      </div>
    </form>
    <p v-if="error" class="feed-message" role="alert">{{ error }}</p>

    <template v-if="category === 'all' && account">
      <div v-if="feed.status.value === 'pending'" class="feed-message" role="status">Загружаем публикации…</div>
      <div v-else-if="feed.error.value" class="feed-message" role="alert">Лента недоступна. <button @click="feed.refresh()">Повторить</button></div>
      <article v-for="post in posts" :key="post.id" class="feed-post">
        <header class="post-byline">
          <span class="social-avatar" aria-hidden="true">{{ post.author.slice(0, 1).toUpperCase() }}</span>
          <div><strong>{{ post.author }}</strong><time :datetime="post.createdAt">{{ date.format(new Date(post.createdAt)) }}</time></div>
        </header>
        <p class="post-body">{{ post.body }}</p>
        <div class="post-actions">
          <button :disabled="busy.has(post.id)" :aria-pressed="!!post.reacted" aria-label="Нравится" @click="react(post)">
            <svg viewBox="0 0 24 24" stroke="currentColor" :fill="post.reacted ? 'currentColor' : 'none'" stroke-width="1.7" aria-hidden="true"><path d="M12 21 3.8 13a5 5 0 0 1 7-7L12 7l1.2-1a5 5 0 0 1 7 7Z"/></svg>{{ post.reactions }}
          </button>
          <button :aria-expanded="selected?.id === post.id" @click="openComments(post)">
            <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><path d="M21 11a8 8 0 0 1-8 8H5l-3 2 1-6a8 8 0 0 1 8-12h2a8 8 0 0 1 8 8Z"/></svg>{{ post.comments }} <span>Комментировать</span>
          </button>
        </div>
        <section v-if="selected?.id === post.id" class="post-comments" aria-label="Комментарии">
          <p v-if="commentLoading" role="status">Загружаем комментарии…</p>
          <p v-if="commentError" role="alert">{{ commentError }}</p>
          <p v-for="item in comments" :key="item.id"><strong>{{ item.author }}</strong> {{ item.body }}</p>
          <form @submit.prevent="sendComment(post)">
            <input v-model="comment" maxlength="1000" required placeholder="Написать комментарий" aria-label="Комментарий">
            <button type="submit" :disabled="commenting || !comment.trim()">Отправить</button>
          </form>
        </section>
      </article>
      <button v-if="lastBatch === 20" class="campus-button" :disabled="loadingMore" @click="morePosts">Предыдущие записи</button>
    </template>

    <article v-for="(item, index) in directory" :key="item.section + item.id" class="feed-post catalog-post" :data-kind="item.section">
      <header class="post-byline">
        <span class="social-avatar" aria-hidden="true">{{ (item.author || item.label).slice(0, 1) }}</span>
        <div><strong>{{ item.author || item.label }}</strong><small>{{ item.category }}<template v-if="item.demo"> · Демо</template></small></div>
      </header>
      <NuxtLink v-if="index === 0" :to="'/' + item.section + '/' + item.id" class="post-cover" :class="'cover-' + item.section">
        <span>{{ item.label }}</span><strong>{{ item.title }}</strong>
      </NuxtLink>
      <h2 v-else><NuxtLink :to="'/' + item.section + '/' + item.id">{{ item.title }}</NuxtLink></h2>
      <p class="post-body">{{ item.description }}</p>
      <NuxtLink class="read-post" :to="'/' + item.section + '/' + item.id">Открыть <span aria-hidden="true">↗</span></NuxtLink>
    </article>
    <p v-if="!directory.length && (category !== 'all' || !posts.length)" class="feed-message">
      {{ projects.error.value || ideas.error.value || events.error.value ? 'Часть записей недоступна. Попробуй обновить страницу.' : 'Здесь пока нет публикаций.' }}
    </p>
  </div>
  <aside class="feed-sidebar" aria-label="Кампус">
    <section class="desktop-account">
      <span class="desktop-avatar" aria-hidden="true">{{ account?.name.slice(0, 1) || 'I' }}</span>
      <h2>{{ account?.name || 'ITHub Socialnet' }}</h2>
      <p>{{ account ? [account.city, account.group].filter(Boolean).join(' · ') : 'Студенческое сообщество' }}</p>
      <NuxtLink :to="account ? '/chats' : '/auth'">{{ account ? 'Открыть чаты' : 'Войти в аккаунт' }} ↗</NuxtLink>
    </section>
    <section class="sidebar-events">
      <header><h2>Ближайшие события</h2><NuxtLink to="/events" aria-label="Все события">↗</NuxtLink></header>
      <NuxtLink v-for="event in upcoming" :key="event.id" class="sidebar-entry" :to="'/events/' + event.id">
        <small>{{ event.date || event.category }}<template v-if="event.demo"> · Демо</template></small>
        <strong>{{ event.title }}</strong>
      </NuxtLink>
      <p v-if="!upcoming.length">{{ events.error.value ? 'Афиша временно недоступна.' : 'Ближайших событий пока нет.' }}</p>
    </section>
    <section class="sidebar-discover">
      <h2>В кампусе</h2>
      <NuxtLink to="/students">Найти людей <span aria-hidden="true">↗</span></NuxtLink>
      <NuxtLink to="/projects">Студенческие проекты <span aria-hidden="true">↗</span></NuxtLink>
      <NuxtLink to="/communities">Сообщества <span aria-hidden="true">↗</span></NuxtLink>
      <NuxtLink to="/ideas">Идеи студентов <span aria-hidden="true">↗</span></NuxtLink>
    </section>
  </aside>
  </div>
</template>

<style scoped lang="less" src="./social-feed.less"></style>
