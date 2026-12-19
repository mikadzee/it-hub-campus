<script setup lang="ts">
import type { CampusOpportunity } from '#shared/opportunities';
const props = defineProps<{ events: CampusOpportunity[]; mini?: boolean }>();
const modes = [{ id: 'month', label: 'Месяц' }, { id: 'week', label: 'Неделя' }, { id: 'list', label: 'Список' }] as const;
const mode = ref<'month' | 'week' | 'list'>('month');
const daysOfWeek = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
function dayKey(date: Date) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(date);
}
const today = useState('campus-today', () => dayKey(new Date()));
const selected = ref(today.value);
const selectedEvent = ref<string>();
const category = ref('');
const categories = computed(() => [...new Set(props.events.map(item => item.category))]);
const entries = computed(() => props.events.filter(item => item.startsAt && (!category.value || item.category === category.value)));
const monthDate = computed(() => new Date(selected.value + 'T12:00:00Z'));
const label = computed(() => new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(monthDate.value));
const monthDays = computed(() => {
  const date = monthDate.value;
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
  if (mode.value === 'week') {
    const monday = new Date(date);
    monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, index) => {
      const current = new Date(monday);
      current.setUTCDate(monday.getUTCDate() + index);
      return dayKey(current);
    });
  }
  const spaces = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  return [...Array(spaces).fill(''), ...Array.from({ length }, (_, index) => dayKey(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), index + 1, 12))))] as string[];
});
const byDay = computed(() => {
  const days = new Map<string, CampusOpportunity[]>();
  for (const item of entries.value) {
    const key = dayKey(new Date(item.startsAt!));
    const list = days.get(key) ?? [];
    list.push(item);
    days.set(key, list);
  }
  return days;
});
const agenda = computed(() => mode.value === 'list'
  ? entries.value.filter(item => dayKey(new Date(item.startsAt!)).startsWith(selected.value.slice(0, 7))).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!))
  : byDay.value.get(selected.value) ?? []);
const detail = computed(() => agenda.value.find(item => item.id === selectedEvent.value));
const activeDayLabel = computed(() => campusDate(selected.value));
function shift(direction: number) {
  const date = monthDate.value;
  if (mode.value === 'week') date.setUTCDate(date.getUTCDate() + 7 * direction);
  else { date.setUTCDate(1); date.setUTCMonth(date.getUTCMonth() + direction); }
  selected.value = dayKey(date);
}
</script>
<template>
  <div :class="mini ? 'v4-stack' : 'v4-columns'">
    <section class="v4-panel v4-stack">
      <div class="v4-inline">
        <h2 style="margin-right:auto">{{ label }}</h2>
        <button class="v4-button" aria-label="Назад" @click="shift(-1)">‹</button>
        <button class="v4-button" aria-label="Вперёд" @click="shift(1)">›</button>
        <button v-if="!mini" class="v4-button" @click="selected = today">Сегодня</button>
      </div>
      <div v-if="!mini" class="v4-inline">
        <button v-for="item in modes" :key="item.id" class="v4-button" :aria-pressed="mode === item.id" @click="mode = item.id">{{ item.label }}</button>
        <select v-if="categories.length" v-model="category" aria-label="Категория" style="width:auto"><option value="">Все категории</option><option v-for="item in categories" :key="item">{{ item }}</option></select>
      </div>
      <div v-if="mode !== 'list'" class="v4-calendar" :class="{ 'v4-mini': mini }">
        <span v-for="day in daysOfWeek" :key="day">{{ day }}</span>
        <template v-for="(day, index) in monthDays" :key="day || index">
          <button v-if="day" class="day" :aria-label="campusDate(day)" :aria-pressed="day === selected" @click="selected = day">
            <span>{{ Number(day.slice(-2)) }}<b v-if="byDay.has(day)" aria-hidden="true"> ·</b></span>
            <small v-if="!mini" v-for="event in byDay.get(day)?.slice(0, 2)" :key="event.id">{{ [event.time, event.title].filter(Boolean).join(' ') }}</small>
          </button>
          <span v-else></span>
        </template>
      </div>
      <NuxtLink v-if="mini" class="v4-link" to="/events?view=calendar">Открыть календарь</NuxtLink>
    </section>
    <section class="v4-panel v4-stack">
      <h2>{{ mode === 'list' ? 'Расписание месяца' : activeDayLabel }}</h2>
      <p v-if="!agenda.length" class="v4-muted">На этот период событий нет.</p>
      <template v-for="event in agenda" :key="event.id">
        <NuxtLink v-if="mini" class="v4-link" :to="'/events/' + event.id">{{ event.title }}</NuxtLink>
        <button v-else class="v4-button" :aria-pressed="detail?.id === event.id" @click="selectedEvent = event.id">{{ event.title }}</button>
      </template>
      <template v-if="detail">
        <img v-if="detail.photo" class="v4-cover" :src="detail.photo" alt="" loading="lazy">
        <p>{{ detail.description }}</p><p>{{ [detail.time, detail.place].filter(Boolean).join(' · ') }}</p>
        <NuxtLink class="v4-link" :to="'/events/' + detail.id">Открыть мероприятие</NuxtLink>
      </template>
    </section>
  </div>
</template>
<style scoped>
.v4-mini > .day { min-height: 36px; padding: 5px; }
.v4-mini > span { padding: 5px; font-size: 11px; }
</style>
