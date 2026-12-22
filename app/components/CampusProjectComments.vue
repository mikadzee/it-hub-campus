<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';

const props = defineProps<{ id: string; owner?: number; catalog: 'projects' | 'events' }>();
interface CommentEntry {
  id: number; authorId: number; avatar?: string; name: string; body: string;
  createdAt: string; editedAt?: string; replyId?: number; replyBody?: string; replyName?: string;
}
interface Thread { comments: CommentEntry[]; count: number; more: boolean; liked: boolean; canModerate: boolean }
const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const route = useRoute();
const url = computed(() => '/api/campus/' + props.catalog + '/' + encodeURIComponent(props.id));
const { data: thread, error, status, refresh } = await useFetch<Thread>(() => url.value + '/comments');
const extra = ref<CommentEntry[]>([]), more = ref(false);
watch(thread, value => { extra.value = []; more.value = !!value?.more; }, { immediate: true });
const entries = computed(() => [...(thread.value?.comments ?? []), ...extra.value]);
const body = ref(''), editId = ref<number>(), editBody = ref(''), reportId = ref<number>(), reason = ref('');
const reply = ref<CommentEntry>(), busy = ref(false), message = ref(''), success = ref('');
const openActions = ref<number>(), confirmDelete = ref<number>();
const list = ref<HTMLElement>(), input = ref<HTMLTextAreaElement>();
const panel = ref<HTMLElement>();
const mobile = ref(false);
let media: MediaQueryList | undefined;
let requestId = '';

async function perform(action: () => Promise<unknown>) {
  if (busy.value) return;
  busy.value = true;
  message.value = success.value = '';
  try {
    await action();
    await refresh();
    if (props.catalog === 'projects') await refreshNuxtData('project-ranking');
  } catch (error) {
    message.value = campusWritingError(error) ?? 'Не удалось выполнить действие. Попробуй ещё раз.';
  } finally { busy.value = false; }
}
async function post() {
  if (!body.value.trim()) return;
  requestId ||= crypto.randomUUID();
  let commentId: number | undefined;
  await perform(async () => {
    const result = await $fetch<{ id: number }>(url.value + '/comments', { method: 'POST',
      body: { body: body.value, requestId, parentId: reply.value?.id } });
    body.value = requestId = '';
    reply.value = undefined;
    commentId = result.id;
  });
  if (commentId) await reveal(commentId);
}
function update(id: number, action: 'edit' | 'delete' | 'report', value?: string) {
  return perform(async () => {
    await $fetch(url.value + '/comments', { method: 'PATCH', body: { id, action, body: value, reason: value } });
    editId.value = reportId.value = confirmDelete.value = undefined;
    openActions.value = undefined;
    if (action === 'delete' && reply.value?.id === id) reply.value = undefined;
    success.value = action === 'report' ? 'Жалоба отправлена.' : action === 'delete' ? 'Комментарий удалён.' : 'Комментарий изменён.';
  });
}
async function loadMore() {
  if (busy.value || !more.value) return;
  busy.value = true;
  try {
    const result = await $fetch<Thread>(url.value + '/comments', { query: { after: entries.value.at(-1)?.id ?? 0 } });
    extra.value.push(...result.comments);
    more.value = result.more;
  } catch { message.value = 'Не удалось загрузить комментарии.'; more.value = false; }
  finally { busy.value = false; }
}
function selectReply(comment: CommentEntry) {
  reply.value = comment;
  openActions.value = undefined;
  void nextTick(() => input.value?.focus({ preventScroll: true }));
}
function show() {
  if (panel.value instanceof HTMLDialogElement && !panel.value.open) panel.value.showModal();
}
function close() { if (panel.value instanceof HTMLDialogElement) panel.value.close(); }
async function reveal(id: number) {
  if (busy.value) return;
  while (more.value && (entries.value.at(-1)?.id ?? 0) < id) await loadMore();
  await nextTick();
  const element = list.value?.querySelector<HTMLElement>('#comment-' + id);
  if (!element || !list.value) return;
  list.value.scrollTop += element.getBoundingClientRect().top - list.value.getBoundingClientRect().top - 8;
}
function fromHash() {
  const match = route.hash.match(/^#comment-(\d+)$/);
  if (!match || !thread.value) return;
  show();
  void reveal(Number(match[1]));
}
function onResize() {
  mobile.value = !!media?.matches;
  void nextTick(fromHash);
}
onMounted(() => {
  media = window.matchMedia('(max-width: 1000px)');
  onResize();
  media.addEventListener('change', onResize);
});
onBeforeUnmount(() => media?.removeEventListener('change', onResize));
watch([() => route.hash, status], () => { if (import.meta.client) fromHash(); }, { flush: 'post' });
watch([body, reply], () => { if (!busy.value) requestId = ''; });
</script>

<template>
  <div class="detail-discussion" id="comments">
    <button v-if="mobile" class="discussion-launch v4-button" type="button" @click="show">
      <SvgIcon icon="icon-chat" aria-hidden="true" /> Комментарии <span>{{ thread?.count ?? 0 }}</span>
    </button>
    <component :is="mobile ? 'dialog' : 'section'" ref="panel" class="discussion-panel"
      aria-labelledby="discussion-heading" @click.self="mobile && close()">
      <div class="discussion-inner">
        <header class="discussion-top">
          <div><h2 id="discussion-heading">Комментарии</h2><span>{{ thread?.count ?? 0 }}</span></div>
          <button v-if="catalog === 'projects' && account && account.id !== owner && !error" type="button" class="v4-button"
            :aria-pressed="thread?.liked" :disabled="busy" @click="perform(() => $fetch(url + '/like', {method:'PUT',body:{active:!thread?.liked}}))">{{ thread?.liked ? 'Поддержано' : 'Поддержать' }}</button>
          <button v-if="mobile" type="button" class="v7-close" aria-label="Закрыть комментарии" @click="close">×</button>
        </header>
        <div ref="list" class="discussion-list">
          <p v-if="status === 'pending' && !thread">Загружаем комментарии…</p>
          <p v-else-if="error">Комментарии недоступны. <button class="v4-button" @click="refresh()">Повторить</button></p>
          <p v-else-if="!entries.length" class="v4-muted">Комментариев пока нет.</p>
          <article v-for="comment in entries" :id="'comment-' + comment.id" :key="comment.id" class="discussion-comment">
            <NuxtLink class="discussion-avatar" :to="'/profile/' + comment.authorId" :aria-label="comment.name" @click="close">
              <CampusAvatar :name="comment.name" :avatar="comment.avatar" />
            </NuxtLink>
            <div class="discussion-bubble">
              <div class="discussion-meta"><NuxtLink :to="'/profile/' + comment.authorId" @click="close"><strong>{{ comment.name }}</strong></NuxtLink>
                <small class="v4-muted">{{ campusDate(comment.createdAt) }}{{ comment.editedAt ? ' · изм.' : '' }}</small>
              </div>
              <button v-if="comment.replyId" type="button" class="discussion-quote" :disabled="!comment.replyName" @click="reveal(comment.replyId)">
                <strong>{{ comment.replyName || 'Комментарий недоступен' }}</strong><span v-if="comment.replyBody">{{ comment.replyBody }}</span>
              </button>
              <form v-if="editId === comment.id" class="v4-form" @submit.prevent="update(comment.id, 'edit', editBody)">
                <textarea v-model="editBody" required maxlength="2000" aria-label="Редактировать комментарий" />
                <div class="v4-inline"><button class="v4-button primary" :disabled="busy">Сохранить</button><button type="button" class="v4-button" @click="editId = undefined">Отмена</button></div>
              </form>
              <p v-else class="discussion-text">{{ comment.body }}</p>
              <div v-if="account" class="discussion-actions">
                <button type="button" @click="selectReply(comment)">Ответить</button>
                <button type="button" aria-label="Действия с комментарием" :aria-expanded="openActions === comment.id" @click="openActions = openActions === comment.id ? undefined : comment.id">⋯</button>
                <template v-if="openActions === comment.id">
                  <button v-if="account.id === comment.authorId" type="button" @click="editId = comment.id; editBody = comment.body; openActions = undefined">Изменить</button>
                  <button v-if="account.id === comment.authorId || thread?.canModerate" type="button" @click="confirmDelete = comment.id">Удалить</button>
                  <button v-if="account.id !== comment.authorId" type="button" @click="reportId = comment.id; reason = ''">Пожаловаться</button>
                </template>
              </div>
              <div v-if="confirmDelete === comment.id" class="v4-inline"><span>Удалить комментарий?</span><button type="button" class="v4-button" @click="confirmDelete = undefined">Отмена</button><button type="button" class="v4-button" :disabled="busy" @click="update(comment.id, 'delete')">Удалить</button></div>
              <form v-if="reportId === comment.id" class="v4-form" @submit.prevent="update(comment.id, 'report', reason)">
                <label>Причина жалобы<input v-model="reason" required maxlength="500"></label>
                <div class="v4-inline"><button class="v4-button primary" :disabled="busy">Отправить</button><button type="button" class="v4-button" @click="reportId = undefined">Отмена</button></div>
              </form>
            </div>
          </article>
          <button v-if="more" class="v4-button" :disabled="busy" @click="loadMore">Ещё комментарии</button>
        </div>
        <footer class="discussion-compose">
          <p v-if="message" class="v4-error" role="alert">{{ message }}</p><p v-if="success" role="status">{{ success }}</p>
          <div v-if="reply" class="v4-inline discussion-reply"><span>Ответ · {{ reply.name }}</span><button class="v7-close" type="button" aria-label="Отменить ответ" @click="reply = undefined">×</button></div>
          <form v-if="account && !error" class="v4-inline" @submit.prevent="post">
            <textarea ref="input" v-model="body" maxlength="2000" rows="2" required aria-label="Твой комментарий" placeholder="Написать комментарий…" />
            <button class="v4-button primary" :disabled="busy || !body.trim()" aria-label="Отправить комментарий"><SvgIcon icon="icon-chat" /></button>
          </form>
          <NuxtLink v-else-if="!account" class="v4-link" :to="{path:'/auth',query:{next:'/' + catalog + '/' + id + '#comments'}}">Войти, чтобы написать</NuxtLink>
        </footer>
      </div>
    </component>
  </div>
</template>

<style scoped>
.detail-discussion { min-width:0; align-self:start; position:sticky; top:16px; }
.discussion-panel { width:100%; min-width:0; border:1px solid var(--v4-line); border-radius:21px; background:#1e1628; color:var(--v4-ink); overflow:hidden; }
.discussion-panel::backdrop { background:#21162e66; }
.discussion-inner { display:flex; flex-direction:column; max-height:min(720px, calc(100dvh - 36px)); }
.discussion-top, .discussion-compose { flex:none; padding:13px 15px; background:#1e1526; }
.discussion-top { display:flex; justify-content:space-between; align-items:center; gap:7px; border-bottom:1px solid var(--v4-line); }
.discussion-top > div { display:flex; align-items:center; gap:7px; }
.discussion-top h2 { font-size:17px; }
.discussion-top span, .discussion-launch span { background:var(--v4-soft); color:var(--v4-primary); border-radius:14px; padding:3px 7px; font-size:12px; }
.discussion-list { min-height:130px; overflow:auto; overscroll-behavior:contain; padding:13px; display:grid; align-content:start; gap:12px; }
.discussion-comment { display:grid; grid-template-columns:30px minmax(0,1fr); align-items:start; gap:7px; }
.discussion-comment:target .discussion-bubble { outline:2px solid #b16acd; }
.discussion-avatar { width:30px; height:30px; border-radius:50%; overflow:hidden; }
.discussion-bubble { min-width:0; padding:9px 10px; background:#1c1520; border-radius:4px 13px 13px; overflow-wrap:anywhere; }
.discussion-meta { display:flex; justify-content:space-between; align-items:start; gap:6px; flex-wrap:wrap; }
.discussion-text { white-space:pre-wrap; margin-block:5px; }
.discussion-quote { display:grid; width:100%; margin-top:5px; padding:5px 8px; border:0; border-inline-start:2px solid #a254c9; border-radius:5px; color:#d5b3e0; background:var(--v4-soft); text-align:start; }
.discussion-quote span { font-size:12px; }
.discussion-actions { display:flex; flex-wrap:wrap; gap:4px 12px; }
.discussion-actions button { padding:2px 0; border:0; background:none; color:#cfb2dc; font-size:12px; cursor:pointer; }
.discussion-compose { border-top:1px solid var(--v4-line); }
.discussion-compose form { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:6px; }
.discussion-compose textarea { resize:vertical; min-height:40px; max-height:130px; }
.discussion-compose svg, .discussion-launch svg { width:19px; height:19px; }
.discussion-reply { justify-content:space-between; padding-inline:7px; color:#cfb2dc; background:var(--v4-soft); }
@media (max-width:1000px) {
  .detail-discussion { position:static; }
  .discussion-launch { width:100%; }
  dialog.discussion-panel { position:fixed; inset:auto 0 0; max-width:none; max-height: min(86dvh, 750px); margin:0; border-radius:24px 24px 0 0; }
  dialog[open] .discussion-inner { min-height:min(58dvh, 460px); max-height:min(85dvh, 735px); padding-bottom:env(safe-area-inset-bottom); }
  dialog[open] .discussion-list { flex:1; min-height:0; }
}
@media (prefers-reduced-motion:no-preference) {
  dialog[open].discussion-panel { animation:discussion-in .25s cubic-bezier(.22,.75,.22,1); }
  @keyframes discussion-in { from { transform:translateY(25px); opacity:0; } }
}
</style>
