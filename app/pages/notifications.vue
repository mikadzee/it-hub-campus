<script setup lang="ts">
type Thread = { id: number; peer: string; body: string | null; unread: number };
const { data: session } = await useCampusAccount();
const request = useRequestFetch();
const { data, error, refresh } = await useAsyncData('unread-dialogs', () =>
  session.value?.account ? request<Thread[]>('/api/chats') : Promise.resolve([]));
const unread = computed(() => (data.value ?? []).filter(thread => thread.unread));
let stream: EventSource | undefined;
onMounted(() => {
  if (!session.value?.account) return;
  stream = new EventSource('/api/chats/live');
  stream.addEventListener('changed', () => void refresh());
  stream.onopen = () => void refresh();
});
onBeforeUnmount(() => stream?.close());
</script>
<template>
  <div class="campus-page notifications">
    <h1 class="campus-title">Уведомления</h1>
    <NuxtLink v-if="!session?.account" class="campus-button" to="/auth">Войти</NuxtLink>
    <p v-else-if="error">Не удалось загрузить уведомления. <button @click="refresh()">Повторить</button></p>
    <p v-else-if="!unread.length" class="campus-panel">Новых личных сообщений нет.</p>
    <section v-else class="campus-list" aria-label="Непрочитанные сообщения">
      <NuxtLink v-for="thread in unread" :key="thread.id" class="campus-panel message-notice" :to="{ path: '/chats', query: { id: thread.id } }">
        <strong>{{ thread.peer }}</strong><span>{{ thread.unread }} непрочитанных</span><p>{{ thread.body }}</p>
      </NuxtLink>
    </section>
  </div>
</template>
<style scoped>
.notifications { max-width: 700px; margin: auto; }
.message-notice { display: flex; flex-wrap: wrap; gap: 8px; overflow-wrap: anywhere; }
.message-notice span { color: var(--campus-accent); margin-left: auto; }
.message-notice p { width: 100%; color: var(--campus-muted); }
</style>
