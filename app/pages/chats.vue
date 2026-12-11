<script setup lang="ts">
type Thread = { id: number; peer: string; body: string | null; unread: number };
type Message = { id: number; authorId: number; body: string; createdAt: string };
type History = { peer: string; blocked: boolean; accountId: number; peerRead: number; messages: Message[]; hasOlder: boolean };

const route = useRoute();
const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const request = useRequestFetch();
const { data: threads, refresh, error: listError } = await useAsyncData('chat-list', () =>
  account.value ? request<Thread[]>('/api/chats') : Promise.resolve([]));
const { data: ideas } = await useFetch<Array<{ id: string; title: string; demo?: boolean }>>('/api/content/ideas');
const discussion = computed(() => typeof route.query.idea === 'string' ? ideas.value?.find(idea => idea.id === route.query.idea) : undefined);
const discussionTab = computed(() => !!route.query.idea || route.query.tab === 'discussions');
const chosen = computed(() => Number(route.query.id) || 0);
const query = ref('');
const filtered = computed(() => (threads.value ?? []).filter(thread => thread.peer.toLowerCase().includes(query.value.trim().toLowerCase())));
const history = ref<History>();
const messages = ref<Message[]>([]);
const draft = ref('');
const error = ref('');
const pending = ref(false);
const olderPending = ref(false);
const loading = ref(false);
const connected = ref(false);
const scrollbox = ref<HTMLElement>();
let revision = 0;
let lastMarked = 0;
const clock = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });

function merge(entries: Message[]) {
  messages.value = [...new Map([...messages.value, ...entries].map(message => [message.id, message])).values()]
    .sort((a, b) => a.id - b.id);
}

async function markRead() {
  const last = messages.value.at(-1);
  if (!last || last.id <= lastMarked || !chosen.value || document.visibilityState !== 'visible') return;
  const version = revision;
  lastMarked = last.id;
  try {
    await $fetch(`/api/chats/${chosen.value}/read`, { method: 'PUT', body: { id: last.id } });
    if (version === revision) void refresh();
  } catch {
    if (version === revision && lastMarked === last.id) lastMarked = 0;
  }
}
function onThreadScroll() {
  const view = scrollbox.value;
  if (view && view.scrollHeight - view.scrollTop - view.clientHeight < 48) void markRead();
}

async function readHistory(reset = false) {
  const id = chosen.value;
  const version = revision;
  if (!id || !account.value) return;
  const view = scrollbox.value;
  const nearBottom = !view || view.scrollHeight - view.scrollTop - view.clientHeight < 90;
  try {
    const rows = await $fetch<History>(`/api/chats/${id}/messages`);
    if (version !== revision) return;
    history.value = { ...rows, hasOlder: reset || !history.value ? rows.hasOlder : history.value.hasOlder };
    merge(rows.messages);
    await nextTick();
    if (version !== revision) return;
    if (reset || nearBottom) {
      if (scrollbox.value) scrollbox.value.scrollTop = scrollbox.value.scrollHeight;
      await markRead();
    }
  } catch {
    if (version === revision) error.value = 'Не удалось обновить переписку.';
  }
}

async function selectThread() {
  revision++;
  lastMarked = 0;
  const version = revision;
  history.value = undefined;
  messages.value = [];
  error.value = '';
  draft.value = '';
  loading.value = !!chosen.value;
  await readHistory(true);
  if (version === revision) loading.value = false;
}

async function older() {
  const before = messages.value[0]?.id;
  if (!before || olderPending.value) return;
  const version = revision;
  const view = scrollbox.value;
  const height = view?.scrollHeight ?? 0;
  olderPending.value = true;
  try {
    const rows = await $fetch<History>(`/api/chats/${chosen.value}/messages`, { query: { before } });
    if (version !== revision || !history.value) return;
    history.value.hasOlder = rows.hasOlder;
    merge(rows.messages);
    await nextTick();
    if (view && version === revision) view.scrollTop += view.scrollHeight - height;
  } catch {
    if (version === revision) error.value = 'Не удалось загрузить предыдущие сообщения.';
  } finally { olderPending.value = false; }
}

async function send() {
  if (pending.value || !draft.value.trim()) return;
  const version = revision;
  pending.value = true;
  error.value = '';
  try {
    const message = await $fetch<Message>(`/api/chats/${chosen.value}/messages`, { method: 'POST', body: { body: draft.value } });
    if (version !== revision) return;
    merge([message]);
    draft.value = '';
    await nextTick();
    if (scrollbox.value) scrollbox.value.scrollTop = scrollbox.value.scrollHeight;
    await refresh();
  } catch {
    if (version === revision) error.value = 'Не удалось отправить сообщение.';
  } finally { pending.value = false; }
}

let stream: EventSource | undefined;
function onVisible() {
  if (document.visibilityState === 'visible') void readHistory();
}
onMounted(() => {
  void selectThread();
  if (!account.value) return;
  stream = new EventSource('/api/chats/live');
  stream.onopen = () => { connected.value = true; void readHistory(); void refresh(); };
  stream.onerror = () => { connected.value = false; };
  stream.addEventListener('changed', () => { void readHistory(); void refresh(); });
  document.addEventListener('visibilitychange', onVisible);
});
onBeforeUnmount(() => {
  stream?.close();
  document.removeEventListener('visibilitychange', onVisible);
});
watch(chosen, selectThread);
useHead({ title: 'Чаты · ITHub Socialnet' });
</script>

<template>
  <div v-if="!account" class="campus-panel chat-signin">
    <h1>Чаты</h1><p>Войди, чтобы написать студенту.</p><NuxtLink class="campus-button primary" to="/auth">Войти</NuxtLink>
  </div>
  <div v-else class="chat-layout" :class="{ 'has-active': chosen || discussion }">
    <section class="chat-directory">
      <header><h1>Чаты</h1><NuxtLink class="campus-button" to="/students">Новый чат</NuxtLink></header>
      <nav class="discussion-tabs" aria-label="Переписки">
        <NuxtLink to="/chats" :aria-current="!discussionTab ? 'page' : undefined">Личные</NuxtLink>
        <NuxtLink to="/chats?tab=discussions" :aria-current="discussionTab ? 'page' : undefined">Обсуждения</NuxtLink>
      </nav>
      <template v-if="discussionTab">
        <NuxtLink v-for="idea in ideas" :key="idea.id" :to="{ path: '/chats', query: { idea: idea.id } }" :aria-current="discussion?.id === idea.id ? 'page' : undefined" class="thread-link">
          <span class="chat-avatar">#</span>
          <span><strong>{{ idea.title }}</strong><small>{{ idea.demo ? 'Демо · ' : '' }}Идея студентов</small></span>
        </NuxtLink>
      </template>
      <template v-else>
      <input v-model="query" class="campus-input" type="search" aria-label="Поиск по чатам" placeholder="Поиск по чатам">
      <p v-if="listError" role="alert">Чаты не загрузились. <button @click="refresh()">Повторить</button></p>
      <p v-else-if="!filtered.length">{{ query ? 'Совпадений нет.' : 'Найди студента и нажми «Написать» в его профиле.' }}</p>
      <NuxtLink v-for="thread in filtered" :key="thread.id" :to="{ path: '/chats', query: { id: thread.id } }" :aria-current="chosen === thread.id ? 'page' : undefined" class="thread-link">
        <span class="chat-avatar" aria-hidden="true">{{ thread.peer.slice(0, 1) }}</span>
        <span><strong>{{ thread.peer }}</strong><small>{{ thread.body || 'Диалог открыт' }}</small></span>
        <span v-if="thread.unread" class="chat-unread">{{ thread.unread }}</span>
      </NuxtLink>
      </template>
    </section>
    <section v-if="discussionTab" class="chat-thread discussion-thread">
      <header><NuxtLink class="back-chat" to="/chats?tab=discussions" aria-label="К обсуждениям">←</NuxtLink><h2>{{ discussion?.title || 'Обсуждения идей' }}</h2></header>
      <IdeaDiscussion v-if="discussion" :key="discussion.id" :idea-id="discussion.id" in-chat />
      <p v-else class="chat-empty">Выбери идею из списка обсуждений.</p>
    </section>
    <section v-else class="chat-thread">
      <header><NuxtLink class="back-chat" to="/chats" aria-label="К списку чатов">←</NuxtLink><div><h2>{{ history?.peer || 'Переписка' }}</h2><p v-if="chosen && !connected">Подключение…</p></div></header>
      <div v-if="!chosen" class="chat-empty">Выбери диалог слева или найди студента.</div>
      <div v-else ref="scrollbox" class="chat-messages" role="log" @scroll.passive="onThreadScroll">
        <button v-if="history?.hasOlder" class="campus-button" :disabled="olderPending" @click="older">Ранние сообщения</button>
        <p v-if="loading">Загружаем историю…</p>
        <p v-else-if="history && !messages.length">Здесь будет ваша переписка.</p>
        <div v-for="message in messages" :key="message.id" class="chat-bubble" :class="{ mine: history?.accountId === message.authorId }">
          <p>{{ message.body }}</p><small>{{ clock.format(new Date(message.createdAt)) }}<template v-if="history?.accountId === message.authorId && history.peerRead >= message.id"> · Прочитано</template></small>
        </div>
      </div>
      <p v-if="error" class="chat-alert" role="alert">{{ error }}</p>
      <p v-if="history?.blocked" class="chat-alert">Отправка сообщений недоступна.</p>
      <form v-else-if="history" class="chat-compose" @submit.prevent="send">
        <textarea v-model="draft" class="campus-input" rows="2" maxlength="2000" aria-label="Сообщение" placeholder="Сообщение" />
        <button class="campus-button primary" :disabled="pending || !draft.trim()">Отправить</button>
      </form>
    </section>
  </div>
</template>

<style scoped lang="less">
.chat-signin { max-width: 700px; margin: auto; display: grid; justify-items: start; gap: 12px; }
.chat-layout { display: grid; grid-template-columns: minmax(210px, 30%) minmax(0, 1fr); min-height: 580px; height: calc(100dvh - 112px); max-width: 1120px; margin: auto; border: 1px solid var(--campus-border); border-radius: 22px; overflow: hidden; background: var(--campus-surface); }
.chat-directory { padding: 14px; overflow: auto; border-right: 1px solid var(--campus-border); }
.chat-directory > header, .chat-thread > header { display: flex; align-items: center; gap: 10px; padding-bottom: 12px; }
.chat-directory > header { justify-content: space-between; flex-wrap: wrap; }
.chat-directory > p { padding: 12px 0; color: var(--campus-muted); }
.thread-link { display: grid; grid-template-columns: 35px minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 10px 6px; border-bottom: 1px solid var(--campus-border); }
.thread-link[aria-current] { background: var(--campus-bg); }
.thread-link small { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--campus-muted); }
.chat-avatar, .chat-unread { display: grid; place-items: center; border-radius: 50%; min-width: 20px; min-height: 20px; padding: 3px; background: var(--campus-action); color: white; }
.chat-avatar { height: 35px; }
.chat-thread { display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; min-width: 0; }
.chat-thread > header { padding: 12px; border-bottom: 1px solid var(--campus-border); }
.chat-thread > header p { color: var(--campus-muted); font-size: 12px; }
.chat-empty { place-self: center; padding: 15px; color: var(--campus-muted); }
.chat-messages { overflow: auto; padding: 12px; }
.chat-bubble { margin: 8px 0; width: fit-content; max-width: min(85%, 440px); border: 1px solid var(--campus-border); background: var(--campus-bg); border-radius: 13px 13px 13px 4px; padding: 8px 11px; }
.chat-bubble.mine { margin-left: auto; border-radius: 13px 13px 4px 13px; border-color: var(--campus-accent); }
.chat-bubble p { white-space: pre-wrap; overflow-wrap: anywhere; }
.chat-bubble small { display: block; color: var(--campus-muted); font-size: 11px; }
.chat-alert { padding: 5px 12px; }
.chat-compose { display: flex; align-items: end; gap: 7px; padding: 10px; border-top: 1px solid var(--campus-border); }
.back-chat { display: none; }
@media (max-width: 700px) {
  .chat-layout { display: block; min-height: 0; height: auto; }
  .chat-directory { border: 0; }
  .chat-layout:not(.has-active) .chat-thread, .chat-layout.has-active .chat-directory { display: none; }
  .chat-layout.has-active .chat-thread { height: max(360px, calc(100dvh - 166px)); }
  .back-chat { display: grid; place-items: center; min-width: 44px; min-height: 44px; }
}
.discussion-tabs { display: flex; gap: 8px; margin-bottom: 10px; }
.discussion-tabs a { padding: 7px; border-radius: 8px; color: var(--campus-muted); }
.discussion-tabs [aria-current] { background: #e4ecd9; color: #35523c; font-weight: 800; }
.discussion-thread > .idea-discussion { border: 0; overflow: auto; }
</style>
