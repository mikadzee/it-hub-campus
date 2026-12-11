<script setup lang="ts">
interface AdminUser { id: number; name: string; email: string; role: string; city: string; group_name: string; blocked: number }
interface AuditEntry { id: number; actor: number; action: string; target: number; created: string }
const request = useRequestFetch();
const { data, error, refresh } = await useAsyncData('campus-admin', () => request<{ users: AdminUser[]; audit: AuditEntry[] }>('/api/admin/users'));
const contentKind = ref<'events' | 'ideas' | 'projects'>('events');
const { data: publications, refresh: refreshContent } = await useFetch<Array<{ id: string; title: string; hidden: boolean }>>(
  () => '/api/content/' + contentKind.value + '?manage=1', { immediate: !error.value }
);
const editor = ref<{ id: string; title: string; hidden: boolean } | 'new'>();
watch(contentKind, () => { editor.value = undefined; });
async function savedContent() {
  editor.value = undefined;
  await refreshContent();
}
const { data: locations, refresh: refreshLocations } = await useFetch<Record<string, Record<string, string[]>>>('/api/locations', { immediate: !error.value });
const groupForm = reactive({ city: '', college: '', name: '' });
const groupMessage = ref('');
const addingGroup = ref(false);
async function addGroup() {
  if (addingGroup.value) return;
  addingGroup.value = true;
  try {
    await $fetch('/api/admin/groups', { method: 'POST', body: groupForm });
    groupForm.name = '';
    await refreshLocations();
    groupMessage.value = 'Группа добавлена и доступна при регистрации.';
  } catch {
    groupMessage.value = 'Не удалось добавить группу. Проверьте поля и наличие дубликата.';
  } finally { addingGroup.value = false; }
}
const query = ref('');
const status = ref('');
const pending = ref<number>();
const message = ref('');
const users = computed(() => (data.value?.users ?? []).filter(user =>
  (!status.value || (status.value === 'blocked') === !!user.blocked) &&
  [user.name, user.email, user.city, user.group_name].join(' ').toLowerCase().includes(query.value.trim().toLowerCase())
));
async function update(user: AdminUser) {
  if (pending.value || !confirm(user.blocked ? 'Разблокировать студента?' : 'Заблокировать студента и завершить его сеансы?')) return;
  pending.value = user.id;
  message.value = '';
  try {
    await $fetch('/api/admin/users', { method: 'PATCH', body: { id: user.id, blocked: !user.blocked } });
    await refresh();
  } catch {
    message.value = 'Не удалось изменить статус.';
  } finally {
    pending.value = undefined;
  }
}
</script>

<template>
  <div class="campus-page admin-page">
    <h1 class="campus-title">Управление кампусом</h1>
    <p v-if="error" class="campus-panel">Войдите под администратором, чтобы открыть панель.</p>
    <template v-else>
      <DiscussionCategoryAdmin />
      <section class="campus-section">
        <h2>Пользователи</h2>
        <div class="campus-list">
          <input v-model="query" type="search" class="campus-input" aria-label="Поиск пользователей" placeholder="Имя, почта, город или группа">
          <select v-model="status" class="campus-input" aria-label="Статус пользователя">
            <option value="">Все статусы</option><option value="active">Активные</option><option value="blocked">Заблокированные</option>
          </select>
          <p v-if="message" role="alert">{{ message }}</p>
          <article v-for="user in users" :key="user.id" class="campus-panel user-row">
            <div><h3>{{ user.name }}</h3><p class="campus-muted">{{ user.email }} · {{ user.city || 'Город не указан' }}</p>
            <p>{{ user.role === 'admin' ? 'Администратор' : 'Студент' }} · {{ user.blocked ? 'Заблокирован' : 'Активен' }}</p></div>
            <button v-if="user.role === 'student'" class="campus-button" :disabled="pending !== undefined" @click="update(user)">{{ user.blocked ? 'Разблокировать' : 'Заблокировать' }}</button>
          </article>
          <p v-if="!users.length" class="campus-panel">Пользователи не найдены.</p>
        </div>
      </section>
      <section class="campus-section">
        <h2>Контент</h2>
        <div class="campus-list">
          <select v-model="contentKind" class="campus-input" aria-label="Тип публикации">
            <option value="events">События</option><option value="ideas">Идеи</option><option value="projects">Проекты</option>
          </select>
          <button class="campus-button" @click="editor = 'new'">Создать публикацию</button>
          <CampusContentEditor v-if="editor" :key="editor === 'new' ? contentKind : editor.id" :kind="contentKind"
            :initial="editor === 'new' ? undefined : editor" admin @saved="savedContent" @cancel="editor = undefined" />
          <article v-for="publication in publications" :key="publication.id" class="campus-panel user-row">
            <p>{{ publication.title }} · {{ publication.hidden ? 'Скрыто' : 'Опубликовано' }}</p>
            <button class="campus-button" @click="editor = publication">Редактировать</button>
          </article>
          <p v-if="!publications?.length" class="campus-muted">Публикаций пока нет.</p>
        </div>
      </section>
      <section class="campus-section">
        <h2>Учебные группы</h2>
        <form class="campus-panel campus-list" @submit.prevent="addGroup">
          <label>Город <input v-model="groupForm.city" class="campus-input" required maxlength="100"></label>
          <label>Колледж <input v-model="groupForm.college" class="campus-input" required maxlength="100"></label>
          <label>Учебная группа <input v-model="groupForm.name" class="campus-input" required maxlength="100"></label>
          <button class="campus-button" :disabled="addingGroup">Добавить группу</button>
          <p v-if="groupMessage" role="status">{{ groupMessage }}</p>
        </form>
        <div v-for="(colleges, city) in locations" :key="city" class="campus-panel campus-list">
          <h3>{{ city }}</h3>
          <p v-for="(groups, college) in colleges" :key="college">{{ college }} · {{ groups.join(', ') }}</p>
        </div>
      </section>
      <section class="campus-section">
        <h2>Журнал действий</h2>
        <div class="campus-list">
          <p v-for="entry in data?.audit" :key="entry.id" class="campus-panel">
            {{ entry.created }} UTC · Администратор №{{ entry.actor }} · {{ entry.action === 'block' ? 'Заблокировал' : 'Разблокировал' }} студента №{{ entry.target }}
          </p>
          <p v-if="!data?.audit.length" class="campus-muted">Записей пока нет.</p>
        </div>
      </section>
    </template>
  </div>
</template>
<style scoped>
.user-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; overflow-wrap: anywhere; }
</style>
