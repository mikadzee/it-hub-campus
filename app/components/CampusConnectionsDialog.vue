<script setup lang="ts">
type Person = { id: number; name: string; avatar?: string; following: boolean };
const props = defineProps<{ profileId: number; viewerId?: number }>();
const emit = defineEmits<{ changed: [] }>();
const dialog = ref<HTMLDialogElement>();
const kind = ref<'followers' | 'following'>('followers');
const search = ref('');
const rows = ref<Person[]>([]);
const next = ref<number>();
const pending = ref(false), changing = ref<number>(), error = ref('');
let request = 0;

async function load(before?: number) {
  const ticket = ++request;
  pending.value = true;
  error.value = '';
  try {
    const result = await $fetch<{ people: Person[]; next?: number }>('/api/campus/profiles/' + props.profileId + '/connections', {
      query: { kind: kind.value, q: search.value, before },
    });
    if (ticket !== request) return;
    rows.value = before ? [...rows.value, ...result.people] : result.people;
    next.value = result.next;
  } catch {
    if (ticket === request) error.value = 'Не удалось загрузить список.';
  } finally { if (ticket === request) pending.value = false; }
}
function open(target: typeof kind.value) {
  rows.value = [];
  next.value = undefined;
  search.value = '';
  kind.value = target;
  dialog.value?.showModal();
  void load();
}
watch(search, () => { if (dialog.value?.open) void load(); });
async function toggle(person: Person) {
  if (changing.value) return;
  changing.value = person.id;
  try {
    await $fetch('/api/campus/follows', { method: 'PUT', body: { peer: person.id, following: !person.following } });
    emit('changed');
    await refreshNuxtData('campus-following-feed');
    await load();
  } catch { error.value = 'Не удалось изменить подписку.'; }
  finally { changing.value = undefined; }
}
defineExpose({ open });
</script>

<template>
  <dialog ref="dialog" class="v7-cover-dialog connections-dialog" aria-labelledby="connections-title">
    <div class="v4-stack">
      <header class="v4-inline"><h2 id="connections-title">{{ kind === 'followers' ? 'Подписчики' : 'Подписки' }}</h2><button class="v7-close" type="button" aria-label="Закрыть" @click="dialog?.close()">×</button></header>
      <input v-model="search" type="search" aria-label="Поиск пользователей" placeholder="Поиск по имени">
      <p v-if="error" class="v4-error">{{ error }}</p>
      <p v-else-if="!rows.length">{{ pending ? 'Загрузка…' : 'Пользователи не найдены.' }}</p>
      <div v-for="person in rows" :key="person.id" class="connection-person">
        <NuxtLink :to="'/profile/' + person.id" @click="dialog?.close()">
          <span class="connection-avatar"><CampusAvatar :avatar="person.avatar" :name="person.name" /></span>
          <strong>{{ person.name }}</strong>
        </NuxtLink>
        <button v-if="viewerId && person.id !== viewerId" type="button" class="v4-button" :class="{ primary: !person.following }"
          :disabled="changing !== undefined" @click="toggle(person)">{{ person.following ? 'Вы подписаны' : 'Подписаться' }}</button>
      </div>
      <button v-if="next" type="button" class="v4-button" :disabled="pending" @click="load(next)">Показать ещё</button>
    </div>
  </dialog>
</template>

<style scoped>
.connections-dialog { width: min(525px, calc(100vw - 24px)); }
.connections-dialog header { justify-content: space-between; }
.connection-person { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.connection-person a { display:flex; align-items:center; gap:8px; min-width:0; overflow-wrap:anywhere; }
.connection-avatar { width:38px; height:38px; flex:none; overflow:hidden; border-radius:50%; }
</style>
