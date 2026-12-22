<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import { campusLabels, type CampusAction, type CampusCatalog, type CampusOpportunity } from '#shared/opportunities';
const props = defineProps<{ catalog: CampusCatalog; id: string }>();
const { data: session } = await useCampusAccount();
const { data: item, status, error, refresh } = await useFetch<CampusOpportunity>('/api/campus/catalog/' + props.catalog, { query: { id: props.id } });
const { data: activity } = await useCampusActivity();
const { busy, message, change } = useCampusAction();
const owner = computed(() => !!item.value?.owner && session.value?.account?.id === item.value.owner);
const canManage = computed(() => owner.value || session.value?.account?.role === 'admin');
const applicationCatalog = ['projects', 'career', 'clubs'].includes(props.catalog);
const editing = ref(false);
const processing = ref<number>();
const decisionError = ref('');
const actionByCatalog = { events: 'register', projects: 'apply', initiatives: 'vote', career: 'apply', clubs: 'join' } as const;
const action = actionByCatalog[props.catalog as keyof typeof actionByCatalog];
const existing = (key: CampusAction) => activity.value.find(entry => entry.catalog === props.catalog && entry.id === props.id && entry.action === key);
const current = computed(() => action ? existing(action) : undefined);
const canAct = computed(() => {
  const entry = item.value;
  if (!entry || !action || (props.catalog === 'projects' && owner.value)) return false;
  if (current.value) return true;
  if (action === 'register') return !entry.past && entry.status !== 'Отменено'
    && (!entry.deadline || Date.parse(entry.deadline) > Date.now()) && (!entry.capacity || entry.capacity > (entry.participants ?? 0));
  if (props.catalog === 'projects') return !!entry.openRole;
  if (props.catalog === 'initiatives') return !['На модерации', 'Отклонена'].includes(entry.status ?? '');
  return true;
});
const actionLabels = { register: 'Записаться', apply: 'Подать заявку', vote: 'Поддержать', join: 'Подать заявку на вступление' };
const activeLabels = { register: 'Отменить регистрацию', apply: 'Отозвать заявку', vote: 'Убрать поддержку', join: 'Отозвать заявку или выйти' };
const statusLabel = computed(() => ({ active: 'Подтверждено', pending: 'На рассмотрении', accepted: 'Принята', rejected: 'Отклонена' })[current.value?.status ?? '']);
const applicantQuery = { catalog: props.catalog, id: props.id };
const { data: applicants, execute: loadApplications } = await useFetch<Array<{ accountId: number; status: string; name: string }>>('/api/campus/applications',
  { query: applicantQuery, immediate: applicationCatalog && !!canManage.value, default: () => [] });
async function decide(accountId: number, decision: 'accepted' | 'rejected') {
  processing.value = accountId;
  decisionError.value = '';
  try {
    await $fetch('/api/campus/applications', { method: 'PATCH', body: { ...applicantQuery, accountId, status: decision } });
    await loadApplications();
    await refresh();
  } catch { decisionError.value = 'Не удалось обработать заявку. Обнови список и попробуй снова.'; }
  finally { processing.value = undefined; }
}
async function toggle(key: CampusAction) {
  if (await change(props.catalog, props.id, key, !existing(key))) await refresh();
}
const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
function addCalendar() {
  const entry = item.value;
  if (!entry?.startsAt) return;
  const stamp = (value: string) => new Date(value).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IThub Socialnet//Calendar//RU','BEGIN:VEVENT',
    'UID:' + entry.id + '@ithub-campus','DTSTAMP:' + stamp(new Date().toISOString()),'DTSTART:' + stamp(entry.startsAt),
    'SUMMARY:' + escape(entry.title), 'LOCATION:' + escape(entry.place ?? ''), 'END:VEVENT','END:VCALENDAR'];
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'campus-event.ics'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
useHead({ title: computed(() => (item.value?.title ?? campusLabels[props.catalog]) + ' · IThub Socialnet') });
</script>
<template>
  <div class="v4-stack">
    <NuxtLink class="v4-link" :to="catalog === 'initiatives' ? '/ideas' : '/' + catalog"><SvgIcon icon="icon-arrow-left" class="campus-link-arrow" aria-hidden="true" /> {{ campusLabels[catalog] }}</NuxtLink>
    <p v-if="status === 'pending'" class="v4-panel v4-skeleton">Загружаем данные…</p>
    <div v-else-if="error || !item" class="v4-panel"><h1 class="v4-title">Страница недоступна</h1><p>Запись могла быть убрана из каталога.</p></div>
    <template v-else>
      <div :class="['opportunity-layout', { 'with-discussion': catalog === 'projects' || catalog === 'events' }]">
      <div class="v4-stack opportunity-main">
      <header :class="[item.photo ? 'v4-panel v4-hero' : 'v4-panel', { 'idea-header': catalog === 'initiatives' }]">
        <img v-if="item.photo" :src="item.photo" alt="" decoding="async">
        <div class="v4-stack">
          <div class="v4-inline"><span class="v4-badge">{{ item.category }}</span><span v-if="item.demo">Демо</span></div>
          <h1 class="v4-title">{{ item.title }}</h1><p v-if="item.city">{{ item.city }}</p>
        </div>
      </header>
      <div class="v4-columns">
        <section class="v4-panel v4-stack">
          <h2>{{ catalog === 'initiatives' ? 'О предложении' : 'Подробности' }}</h2>
          <p style="white-space:pre-line;max-width:76ch">{{ item.description }}</p>
          <template v-for="[label, content] in [['Для кого', item.audience], ['Программа', item.agenda], ['Спикеры', item.speakers],
            ['Требования', item.requirements], ['Обязанности', item.responsibilities], ['Условия', item.conditions],
            ['Проблема', item.problem], ['Цели', item.goals]]" :key="label">
            <div v-if="content"><h3>{{ label }}</h3><p style="white-space:pre-line">{{ content }}</p></div>
          </template>
          <div v-if="item.github || item.figma" class="v4-inline"><a v-if="item.github" class="v4-link" :href="item.github" rel="noopener noreferrer">GitHub</a><a v-if="item.figma" class="v4-link" :href="item.figma" rel="noopener noreferrer">Figma</a></div>
          <p v-if="item.author || item.organizer"><NuxtLink v-if="item.owner && !item.organizer" :to="'/profile/'+item.owner" class="v4-link">{{item.author}} <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><span v-else>{{item.organizer || item.author}}</span></p>
          <div v-if="item.tags.length" class="v4-inline"><span v-for="tag in item.tags" :key="tag" class="v4-badge">{{ tag }}</span></div>
          <p v-if="item.response"><strong>Ответ администрации</strong><br>{{ item.response }}</p>
          <div v-if="item.history?.length" class="idea-history v4-stack"><h2>История рассмотрения</h2><p v-for="record in item.history" :key="record.createdAt + record.status">{{ campusDate(record.createdAt) }} · {{ record.status }}</p></div>
          <template v-if="catalog === 'projects' && item.members?.length">
            <h2>Команда</h2><div class="v4-inline"><NuxtLink v-for="member in item.members" :key="member.id" :to="'/profile/'+member.id" class="v4-badge">{{member.name}}</NuxtLink></div>
          </template>
        </section>
        <aside class="v4-panel v4-stack">
          <h2>{{ catalog === 'events' ? 'Участие' : catalog === 'initiatives' ? 'Рассмотрение' : 'Возможность' }}</h2>
          <p v-if="item.status" class="v4-badge">{{ item.status }}</p>
          <p v-if="item.startsAt || item.date">{{ [campusDate(item.startsAt) || item.date, item.time].filter(Boolean).join(' · ') }}</p>
          <p v-else-if="item.time">{{ item.time }}</p>
          <p v-if="item.place">{{ item.place }}</p>
          <p v-if="item.format">{{ item.format }}</p>
          <p v-if="item.deadline">Подать заявку до {{ campusDate(item.deadline) }}</p>
          <p v-if="item.openRole"><strong>Открытая роль</strong><br>{{ item.openRole }}</p>
          <p v-if="catalog === 'events' && item.capacity">Свободно мест: {{ Math.max(0, item.capacity - (item.participants ?? 0)) }} из {{ item.capacity }}</p>
          <CampusIdeaLike v-if="catalog === 'initiatives'" :pressed="!!current" :count="item.support ?? 0"
            :disabled="busy || !canAct" @toggle="toggle('vote')" />
          <p v-if="current && action !== 'vote'" role="status">Статус: {{ statusLabel }}</p>
          <a v-if="catalog === 'career' && item.externalUrl" class="v4-button primary" :href="item.externalUrl" rel="noopener noreferrer">Откликнуться на сайте компании</a>
          <button v-else-if="action && action !== 'vote' && canAct" class="v4-button primary" :disabled="busy" @click="toggle(action)">{{ current ? activeLabels[action] : actionLabels[action] }}</button>
          <p v-else-if="catalog === 'events'">Регистрация закрыта.</p>
          <button v-if="['events', 'career'].includes(catalog)" class="v4-button" :aria-pressed="!!existing('bookmark')" :disabled="busy" @click="toggle('bookmark')">{{ existing('bookmark') ? 'Сохранено' : 'Сохранить' }}</button>
          <button v-if="catalog === 'events' && item.startsAt" class="v4-button" @click="addCalendar">Добавить в календарь</button>
          <a v-if="catalog !== 'career' && item.externalUrl" class="v4-link" :href="item.externalUrl" rel="noopener noreferrer">Официальная ссылка</a>
          <button v-if="owner && ['projects', 'initiatives'].includes(catalog)" class="v4-button" @click="editing = !editing">Редактировать</button>
          <p v-if="message" class="v4-error" role="alert">{{ message }}</p>
        </aside>
      </div>
      <CampusOpportunityForm v-if="editing" :catalog="catalog" :initial="item" @cancel="editing = false" @saved="editing = false; refresh()" />
      <IdeaDiscussion v-if="catalog === 'initiatives' && !item.demo" :idea-id="id" />
      <section v-if="applicationCatalog && canManage" class="v4-panel v4-stack">
        <h2>Заявки</h2>
        <p v-if="decisionError" class="v4-error" role="alert">{{ decisionError }}</p>
        <p v-if="!applicants.length" class="v4-muted">Заявок пока нет.</p>
        <article v-for="applicant in applicants" :key="applicant.accountId" class="v4-row">
          <NuxtLink class="v4-avatar" :to="'/profile/'+applicant.accountId" :aria-label="applicant.name">{{ applicant.name.slice(0, 1) }}</NuxtLink>
          <p>{{ applicant.name }} · {{ { pending: 'На рассмотрении', accepted: 'Принята', rejected: 'Отклонена' }[applicant.status] }}</p>
          <div v-if="applicant.status === 'pending'" class="v4-inline">
            <button class="v4-button primary" :disabled="processing !== undefined" @click="decide(applicant.accountId, 'accepted')">Принять</button>
            <button class="v4-button" :disabled="processing !== undefined" @click="decide(applicant.accountId, 'rejected')">Отклонить</button>
          </div>
        </article>
      </section>
      </div>
      <CampusProjectComments v-if="catalog === 'projects' || catalog === 'events'" :key="catalog + id" :catalog="catalog" :id="id" :owner="item.owner" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.opportunity-layout { display:grid; gap:20px; min-width:0; }
.opportunity-main { min-width:0; }
@media (min-width:1001px) {
  .with-discussion { grid-template-columns:minmax(0, 1fr) minmax(285px, 31%); align-items:start; }
}
@media (min-width:841px) and (max-width:1330px) {
  .with-discussion .v4-columns { grid-template-columns:minmax(0,1fr); }
}
.idea-header {
  padding: clamp(20px, 3vw, 36px);
  background: linear-gradient(115deg, #1c1520 60%, #23142a);
}
.idea-history {
  border-top: 1px solid var(--v4-line);
  padding-top: 16px;
  color: var(--v4-muted);
}
.idea-history h2 { color: var(--v4-ink, #cac1e3); font-size: 16px; }
.idea-history p { font-size: 13px; }
</style>
