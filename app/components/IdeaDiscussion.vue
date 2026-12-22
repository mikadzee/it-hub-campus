<script setup lang="ts">
type Comment = { id: number; body: string; createdAt: string; author: string; authorId: number; moderator: number; avatar?: string; editedAt?: string; parentId?: number; parentAuthor?: string; deleted: number; canEdit: number; canDelete: number };
const props = defineProps<{ ideaId: string; embedded?: boolean }>();
const { data: session } = await useCampusAccount();
const endpoint = computed(() => '/api/ideas/' + encodeURIComponent(props.ideaId) + '/comments');
const { data: comments, status, error, refresh } = await useFetch<Comment[]>(endpoint, { immediate: !!session.value?.account });
const draft = ref('');
const composer = ref<HTMLTextAreaElement>();
const pending = ref(false);
const sendError = ref('');
const reply = ref<Comment>();
const editing = ref<Comment>();
const confirming = ref<number>();
function answer(comment: Comment) {
  if (editing.value) draft.value = '';
  editing.value = undefined;
  reply.value = comment;
  composer.value?.focus();
}
function edit(comment: Comment) {
  reply.value = undefined;
  editing.value = comment;
  draft.value = comment.body;
  composer.value?.focus();
}
async function remove(comment: Comment) {
  if (pending.value) return;
  pending.value = true;
  sendError.value = '';
  try {
    await $fetch(endpoint.value, { method: 'PATCH', body: { commentId: comment.id, remove: true } });
    confirming.value = undefined;
    if (reply.value?.id === comment.id) reply.value = undefined;
    if (editing.value?.id === comment.id) { editing.value = undefined; draft.value = ''; }
    await refresh();
  } catch { sendError.value = 'Не удалось удалить комментарий.'; }
  finally { pending.value = false; }
}
const time = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' });
async function send() {
  if (pending.value || !draft.value.trim()) return;
  pending.value = true;
  sendError.value = '';
  try {
    await $fetch(endpoint.value, editing.value
      ? { method: 'PATCH', body: { commentId: editing.value.id, body: draft.value } }
      : { method: 'POST', body: { body: draft.value, parentId: reply.value?.id } });
    editing.value = undefined;
    reply.value = undefined;
    draft.value = '';
    await refresh();
  } catch (error) { sendError.value = campusWritingError(error) ?? 'Комментарий не отправился. Попробуйте ещё раз.'; }
  finally { pending.value = false; }
}
function composerEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  void send();
}

let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  if (session.value?.account) timer = setInterval(() => {
    if (document.visibilityState === 'visible' && !pending.value && status.value !== 'pending') void refresh();
  }, 4500);
});
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <section class="idea-discussion" :class="{ 'is-embedded': embedded }">
    <header>
      <h2>Комментарии <span v-if="comments?.length" class="comment-count">{{ comments.length }}</span></h2>

    </header>
    <NuxtLink v-if="!session?.account" class="v4-button discussion-signin" :to="{ path: '/auth', query: { next: '/ideas/' + ideaId } }">Войти, чтобы обсудить</NuxtLink>
    <template v-else>
      <p v-if="error" class="v4-error" role="alert">Не удалось загрузить комментарии. <button class="v4-link" @click="refresh()">Повторить</button></p>
      <p v-else-if="!comments?.length" class="discussion-empty">{{ status === 'pending' ? 'Загружаем обсуждение…' : 'Начни обсуждение первым.' }}</p>
      <div v-else class="discussion-messages" role="log">
        <article v-for="comment in comments" :key="comment.id">
          <NuxtLink class="discussion-avatar" :to="'/profile/'+comment.authorId" :aria-label="comment.author"><CampusAvatar :name="comment.author" :avatar="comment.avatar"/></NuxtLink>
          <div class="comment-content">
            <header><NuxtLink :to="'/profile/'+comment.authorId"><strong>{{ comment.author }}</strong></NuxtLink><span v-if="comment.moderator" class="v4-badge">Модератор</span><time :datetime="comment.createdAt">{{ time.format(new Date(comment.createdAt)) }}</time>
              <small v-if="comment.editedAt && !comment.deleted">изменено</small></header>
            <p v-if="comment.parentId" class="reply-context">{{ comment.parentAuthor ? 'В ответ на сообщение: ' + comment.parentAuthor : 'В ответ на недоступное сообщение' }}</p>
            <p>{{ comment.deleted ? 'Комментарий удалён.' : comment.body }}</p>
            <div v-if="!comment.deleted" class="discussion-actions">
              <button :disabled="pending" @click="answer(comment)">Ответить</button>
              <button v-if="comment.canEdit" :disabled="pending" @click="edit(comment)">Изменить</button>
              <button v-if="comment.canDelete && confirming !== comment.id" :disabled="pending" @click="confirming = comment.id">Удалить</button>
              <template v-if="confirming === comment.id">
                <button :disabled="pending" @click="remove(comment)">Подтвердить удаление</button>
                <button @click="confirming = undefined">Отмена</button>
              </template>
            </div>
          </div>
        </article>
      </div>
      <div v-if="editing || reply" class="reply-context">{{ editing ? 'Редактирование комментария' : 'Ответ для ' + reply?.author }}
        <button @click="if (editing) draft = ''; editing = undefined; reply = undefined">Отмена</button>
      </div>
      <form @submit.prevent="send">
        <textarea ref="composer" v-model="draft" class="discussion-input" rows="1" @keydown.enter="composerEnter" maxlength="1000" placeholder="Написать комментарий" aria-label="Комментарий" required />
        <button class="discussion-send" :disabled="pending || !draft.trim()" :aria-label="editing ? 'Сохранить' : 'Отправить'">
          <CampusGlyph :name="editing ? 'check' : 'send'" />
        </button>
      </form>
      <small class="discussion-keyboard v4-muted">Enter — отправить · Shift+Enter — новая строка</small>
      <p v-if="sendError" class="v4-error" role="alert">{{ sendError }}</p>
    </template>
  </section>
</template>

<style scoped lang="less">
.idea-discussion {
  padding: clamp(12px, 3vw, 22px); border: 1px solid var(--v4-line); border-radius: 18px;
  background: #1c1520; display: grid; align-content: start; gap: 12px;
}
.idea-discussion.is-embedded { margin-top: 12px; }
.comment-count { margin-inline-start: 4px; color: var(--v4-muted); font-size: 13px; font-weight: 500; }
.idea-discussion > header {
  display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px;
  & h2 { font-size: 18px; letter-spacing: -.025em; }
  & a { color: #d6aae6; font-size: 13px; font-weight: 750; }
}
.discussion-signin { justify-self: start; font-size: 13px; }
.discussion-empty { color: var(--v4-muted); font-size: 13px; }
.discussion-messages { display: grid; max-height: 55dvh; overflow: auto; }
.is-embedded .discussion-messages { max-height: none; overflow: visible; }
.discussion-messages article {
  display: grid; grid-template-columns: 31px minmax(0, 1fr); gap: 10px; padding-block: 11px; overflow-wrap: anywhere;
  & + article { border-top: 1px solid var(--v4-line); }
}
.discussion-avatar { display: grid; place-items: center; width: 31px; height: 31px; border-radius: 10px; background: #20152b; color: #d1b3e5; overflow: hidden; font-size: 13px; font-weight: 800; }
.comment-content header {
  display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: baseline;
  & strong { font-size: 13px; }
  & time, & small { color: var(--v4-muted); font-size: 11px; }
}
.comment-content p { margin-top: 5px; max-width: 76ch; font-size: 14px; line-height: 1.5; white-space: pre-wrap; }
.discussion-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 3px; }
.discussion-actions button, .reply-context button { color: #d6aae6; min-height: 36px; font-size: 12px; font-weight: 750; }
.discussion-actions button:hover, .reply-context button:hover { text-decoration: underline; }
.reply-context { border-inline-start: 2px solid #526439; padding: 3px 7px; color: var(--v4-muted); font-size: 12px; }
.idea-discussion form {
  display: flex; gap: 6px; align-items: end; padding: 5px; border: 1px solid var(--v4-line); border-radius: 25px; background: #1c1520;
  &:focus-within { border-color: #5e366f; box-shadow: 0 0 0 3px #bf89d622; }
  & textarea {
    flex: 1; min-width: 0; min-height: 42px; max-height: 140px; field-sizing: content; padding: 10px 12px;
    resize: none; font-size: 14px; color: inherit; background: #1c1520; border: 0; border-radius: 22px;
    &:focus-visible { outline: none; }
  }
}
.discussion-send { display: grid; place-items: center; width: 42px; height: 42px; flex: none; border: 0; border-radius: 50%; color: #fff; background: #8422a8; font-size: 17px; cursor: pointer; }
.discussion-send:disabled { opacity: .5; cursor: default; }
.discussion-keyboard { padding-inline: 8px; }
@media (hover: none) { .discussion-keyboard { display: none; } }
</style>
