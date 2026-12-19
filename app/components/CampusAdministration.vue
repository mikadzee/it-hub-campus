<script setup lang="ts">
import { campusRoleLabels, type CampusRole } from '#shared/campus-roles';
import { campusLabels, campusPath, type CampusOpportunity } from '#shared/opportunities';
const { data: session } = await useCampusAccount();
const admin = computed(() => session.value?.account?.role === 'admin');
const catalogs = ['events', 'ideas', 'projects'] as const;
const apiCatalogs = { events: 'events', ideas: 'initiatives', projects: 'projects' } as const;
const section = ref<typeof catalogs[number] | 'overview' | 'students' | 'groups'>('overview');
const entriesNavigation = catalogs.map(id => ({ id, label: campusLabels[apiCatalogs[id]] }));
const navigation = [{ id: 'overview', label: 'Обзор' }, { id: 'students', label: 'Студенты' }, { id: 'groups', label: 'Кампусы и группы' }, ...entriesNavigation] as const;
const { data: overview, refresh: refreshOverview } = await useFetch<{ students: number; events: number; registrations: number; initiatives: number; applications: number; campuses: { city: string; total: number }[] }>('/api/campus/overview', { immediate: !!admin.value });
const { data: users, refresh: refreshUsers } = await useFetch<{ users: { id: number; name: string; city: string; group_name: string; blocked: number; role: CampusRole }[] }>('/api/admin/users', { immediate: !!admin.value });
const { data: locations, refresh: refreshLocations } = await useFetch<Record<string, Record<string, string[]>>>('/api/locations', { default: () => ({}) });
const activeCatalog = computed(() => {
  const match = catalogs.find(item => item === section.value);
  return match ? apiCatalogs[match] : undefined;
});
const entries = ref<CampusOpportunity[]>([]);
const loading = ref(false);
const query = ref('');
const order = ref('recent');
const page = ref(1);
const notice = ref('');
const archived = ref(false);
const editing = ref<CampusOpportunity | 'new'>();
const group = reactive({ city: '', college: '', name: '', direction: '', course: '' });
const token = ref(0);
async function load() {
  const catalog = activeCatalog.value;
  const request = ++token.value;
  if (!catalog || !admin.value) { loading.value = false; return; }
  loading.value = true; notice.value = '';
  try {
    const data = await $fetch<CampusOpportunity[]>('/api/campus/catalog/' + catalog, { query: { manage: 1 } });
    if (request === token.value) entries.value = data;
  } catch {
    if (request === token.value) { entries.value = []; notice.value = 'Не удалось загрузить каталог.'; }
  } finally { if (request === token.value) loading.value = false; }
}
watch(section, () => { query.value = ''; page.value = 1; editing.value = undefined; archived.value = false; load(); });
watch([query, order, archived], () => page.value = 1);
const matching = computed(() => {
  const q = query.value.toLowerCase().trim();
  const result = entries.value.filter(item => (!archived.value || item.hidden) && [item.title,item.city,item.category].join(' ').toLowerCase().includes(q));
  return order.value === 'name' ? [...result].sort((a,b) => a.title.localeCompare(b.title,'ru')) : result;
});
const visible = computed(() => matching.value.slice((page.value - 1) * 10, page.value * 10));
const students = computed(() => (users.value?.users ?? []).filter(user => [user.name, user.city, user.group_name].join(' ').toLowerCase().includes(query.value.toLowerCase().trim())));
const metrics = computed(() => overview.value ? [
  ['Активные студенты', overview.value.students], ['Предстоящие мероприятия', overview.value.events],
  ['Регистрации', overview.value.registrations], ['Инициативы на рассмотрении', overview.value.initiatives],
  ['Ожидающие заявки', overview.value.applications],
] : []);
async function addGroup() {
  notice.value = '';
  try { await $fetch('/api/admin/groups', { method: 'POST', body: group }); await refreshLocations(); group.name = ''; notice.value = 'Группа добавлена.'; }
  catch { notice.value = 'Не удалось добавить группу. Проверь данные.'; }
}
async function block(user: { id: number; name: string; blocked: number }) {
  if (!window.confirm((user.blocked ? 'Разблокировать ' : 'Заблокировать ') + user.name + '?')) return;
  try { await $fetch('/api/admin/users', { method: 'PATCH', body: { id: user.id, blocked: !user.blocked } }); await refreshUsers(); await refreshOverview(); }
  catch { notice.value = 'Не удалось изменить доступ.'; }
}
async function saved() { editing.value = undefined; await load(); await refreshOverview(); }
</script>
<template>
  <div class="v4-admin-settings">
  <header class="v4-head"><div><h2>Управление кампусом</h2><p class="v4-muted">Записи, участники и обработка заявок</p></div></header>
  <p v-if="!admin" class="v4-panel">Для доступа нужна роль администратора.</p>
  <template v-else>
    <div class="v4-toolbar"><button v-for="item in navigation" :key="item.id" class="v4-button" :aria-pressed="section === item.id" @click="section = item.id">{{ item.label }}</button></div>
    <p v-if="notice" class="v4-panel" role="status">{{ notice }}</p>
    <div v-if="section === 'overview'" class="v4-stack">
      <div class="v4-metrics"><article v-for="[label, number] in metrics" :key="label" class="v4-panel"><strong>{{ number }}</strong>{{ label }}</article></div>
      <section class="v4-panel v4-stack"><h2>Активность по кампусам</h2><p v-for="campus in overview?.campuses" :key="campus.city">{{ campus.city }} · {{ campus.total }} активных студентов</p><p v-if="!overview?.campuses.length" class="v4-muted">Данных пока нет.</p></section>
    </div>
    <section v-else-if="section === 'students'" class="v4-panel v4-stack">
      <input v-model="query" type="search" aria-label="Поиск студентов" placeholder="Имя, город или группа">
      <div class="v4-table-wrap"><table class="v4-table"><thead><tr><th>Имя</th><th>Кампус</th><th>Группа</th><th>Роль</th><th>Доступ</th></tr></thead><tbody>
        <tr v-for="user in students.slice((page - 1) * 10, page * 10)" :key="user.id"><td>{{ user.name }}</td><td>{{ user.city }}</td><td>{{ user.group_name }}</td><td>{{ campusRoleLabels[user.role] }}</td><td><button v-if="user.role !== 'admin'" class="v4-button" @click="block(user)">{{ user.blocked ? 'Разблокировать' : 'Заблокировать' }}</button><span v-else>Активен</span></td></tr>
      </tbody></table></div>
      <p v-if="!students.length">Совпадений нет.</p>
      <div class="v4-inline"><button class="v4-button" :disabled="page === 1" @click="page--">Назад</button><span>{{ page }}</span><button class="v4-button" :disabled="page * 10 >= students.length" @click="page++">Дальше</button></div>
    </section>
    <section v-else-if="section === 'groups'" class="v4-columns">
      <form class="v4-panel v4-form" @submit.prevent="addGroup"><h2>Добавить учебную группу</h2>
        <label>Город<input v-model="group.city" required maxlength="100"></label><label>Колледж<input v-model="group.college" required maxlength="100"></label><label>Группа<input v-model="group.name" required maxlength="100"></label><label>Направление<input v-model="group.direction" maxlength="100"></label><label>Курс<select v-model="group.course"><option value="">Не указан</option><option v-for="course in 5" :key="course" :value="String(course)">{{ course }}</option></select></label><button class="v4-button primary">Добавить</button>
      </form>
      <div class="v4-panel v4-stack"><h2>Справочник</h2><div v-for="(colleges, city) in locations" :key="city"><h3>{{ city }}</h3><p v-for="(names, college) in colleges" :key="college">{{ college }} · {{ names.join(', ') }}</p></div></div>
    </section>
    <section v-else-if="activeCatalog" class="v4-stack">
      <div class="v4-toolbar">
        <input v-model="query" type="search" aria-label="Поиск записей" placeholder="Название, категория или кампус">
        <select v-model="order" aria-label="Сортировка"><option value="recent">Сначала новые</option><option value="name">По названию</option></select>
        <button class="v4-button" :aria-pressed="archived" @click="archived = !archived">Только архив</button><button class="v4-button primary" @click="editing = 'new'">Создать</button>
      </div>
      <CampusOpportunityForm v-if="editing" :key="editing === 'new' ? activeCatalog + '-new' : editing.id" :catalog="activeCatalog" :initial="editing === 'new' ? undefined : editing" manage :show-archive="activeCatalog !== 'events'" @saved="saved" @cancel="editing = undefined" />
      <p v-if="loading" class="v4-panel v4-skeleton">Загружаем записи…</p>
      <p v-else-if="!visible.length" class="v4-panel">Записей нет.</p>
      <div v-else class="v4-panel v4-table-wrap"><table class="v4-table"><thead><tr><th>Название</th><th>Категория</th><th>Кампус</th><th>Статус</th><th>Действия</th></tr></thead><tbody>
        <tr v-for="item in visible" :key="item.id"><td>{{ item.title }}</td><td>{{ item.category }}</td><td>{{ item.city || 'Все' }}</td><td>{{ item.hidden ? 'В архиве' : item.status || 'Активна' }}</td><td class="v4-inline"><button class="v4-button" @click="editing = item">Изменить</button><NuxtLink v-if="!item.hidden" class="v4-link" :to="campusPath(activeCatalog, item.id)">Открыть</NuxtLink></td></tr>
      </tbody></table></div>
      <div class="v4-inline"><button class="v4-button" :disabled="page === 1" @click="page--">Назад</button><span>{{ page }}</span><button class="v4-button" :disabled="page * 10 >= matching.length" @click="page++">Дальше</button></div>
    </section>
  </template>
  </div>
</template>
<style scoped>
.v4-admin-settings { min-width: 0; }
</style>
