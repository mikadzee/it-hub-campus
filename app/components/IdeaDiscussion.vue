<script setup lang="ts">
type Comment = { id: number; body: string; createdAt: string; author: string; editedAt?: string; parentId?: number; parentAuthor?: string; deleted: number; canEdit: number; canDelete: number };
const props = defineProps<{ ideaId: string; inChat?: boolean }>();
const { data: session } = await useCampusAccount();
const endpoint = computed(() => '/api/ideas/' + encodeURIComponent(props.ideaId) + '/comments');
const { data: comments, status, error, refresh } = await useFetch<Comment[]>(endpoint, { immediate: !!session.value?.account });
const draft = ref('');
const pending = ref(false);
const sendError = ref('');
const reply = ref<Comment>();
const editing = ref<Comment>();
const confirming = ref<number>();
function edit(comment: Comment) {
  reply.value = undefined;
  editing.value = comment;
  draft.value = comment.body;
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
  } catch { sendError.value = 'Комментарий не отправился. Попробуйте ещё раз.'; }
  finally { pending.value = false; }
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
  <section class="idea-discussion">
    <header>
      <h2>Обсуждение</h2>
      <NuxtLink v-if="!inChat && session?.account" :to="{ path: '/chats', query: { idea: ideaId } }">Открыть в чатах ↗</NuxtLink>
    </header>
    <NuxtLink v-if="!session?.account" class="campus-button" to="/auth">Войти, чтобы обсудить</NuxtLink>
    <template v-else>
      <p v-if="error" role="alert">Обсуждение недоступно. <button @click="refresh()">Повторить</button></p>
      <p v-else-if="!comments?.length">{{ status === 'pending' ? 'Загружаем обсуждение…' : 'Начни обсуждение первым.' }}</p>
      <div v-else class="discussion-messages" role="log">
        <article v-for="comment in comments" :key="comment.id">
          <span class="discussion-avatar" aria-hidden="true">{{ comment.author.slice(0, 1) }}</span>
          <div>
            <strong>{{ comment.author }}</strong> <time :datetime="comment.createdAt">{{ time.format(new Date(comment.createdAt)) }}</time>
            <small v-if="comment.editedAt && !comment.deleted"> · изменено</small>
            <p v-if="comment.parentId" class="reply-context">{{ comment.parentAuthor ? 'В ответ на сообщение: ' + comment.parentAuthor : 'В ответ на недоступное сообщение' }}</p>
            <p>{{ comment.deleted ? 'Комментарий удалён.' : comment.body }}</p>
            <div v-if="!comment.deleted" class="discussion-actions">
              <button :disabled="pending" @click="editing = undefined; reply = comment">Ответить</button>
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
        <textarea v-model="draft" class="campus-input" rows="2" maxlength="1000" placeholder="Написать комментарий" aria-label="Комментарий" required />
        <button class="campus-button primary" :disabled="pending || !draft.trim()">{{ editing ? 'Сохранить' : 'Отправить' }}</button>
      </form>
      <p v-if="sendError" role="alert">{{ sendError }}</p>
    </template>
  </section>
</template>

<style scoped lang="less">
.idea-discussion { padding: clamp(12px, 3vw, 22px); border: 1px solid var(--campus-border); border-radius: 18px; background: var(--campus-surface); display: grid; align-content: start; gap: 12px; }
.idea-discussion > header { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px; }
.idea-discussion > header a { color: var(--campus-accent); font-weight: 750; }
.idea-discussion form { display: flex; gap: 8px; align-items: end; }
.discussion-messages { display: grid; gap: 8px; max-height: 55dvh; overflow: auto; }
.discussion-messages article { display: flex; gap: 8px; padding: 9px; border-bottom: 1px solid var(--campus-border); overflow-wrap: anywhere; }
.discussion-messages article p { white-space: pre-wrap; margin-top: 3px; }
.discussion-messages time { color: var(--campus-muted); font-size: 11px; }
.discussion-avatar { display: grid; place-items: center; flex: 0 0 30px; height: 30px; border-radius: 50%; background: #e4ecd9; color: #35523c; font-weight: 800; }

.discussion-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 6px; }
.discussion-actions button, .reply-context button { color: var(--campus-accent); min-height: 35px; font-size: 13px; font-weight: 750; }
.reply-context { border-inline-start: 2px solid #becbad; padding: 3px 7px; color: var(--campus-muted); font-size: 12px; }
</style>
