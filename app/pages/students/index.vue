<script setup lang="ts">
import { sections } from '#shared/campus';
import SvgIcon from '~/components/shared/SvgIcon.vue';

type Student = { id: string; title: string; category: string; description: string; tags: string[]; city: string; program: string; course: number | null; campus?: string; joinedAt?: string | null; interests?: string; sameGroup?: boolean; lookingForTeam?: boolean; demo?: boolean };
const route = useRoute();
const request = useRequestFetch();
const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const { data, error, refresh } = await useAsyncData('people-directory', () => request<Student[]>('/api/students'));
const examples = sections.students.items.map((item, index) => ({
  ...item, city: 'Ставрополь', program: index === 0 ? 'Дизайн' : 'Разработка', course: index === 0 ? 2 : 1, demo: true,
}));
const directory = computed(() => [
  ...(data.value ?? []).filter(person => person.id !== String(account.value?.id)),
  ...examples,
]);
const cities = computed(() => [...new Set([account.value?.city, ...directory.value.map(person => person.city)].filter(Boolean))] as string[]);
const city = ref(account.value?.city || 'Ставрополь');
const search = ref('');
watch(() => route.query.q, value => { search.value = typeof value === 'string' ? value : ''; }, { immediate: true });
const available = computed(() => directory.value.filter(person => !city.value || person.city === city.value));
const direction = ref('');
const course = ref<number | null>(null);
const campus = ref('');
const onlyGroup = ref(false);
const campuses = computed(() => [...new Set(available.value.flatMap(person => 'campus' in person && person.campus ? [person.campus] : []))]);
const courses = computed(() => [...new Set(available.value.flatMap(person => person.course ? [person.course] : []))].sort());
type Entry = typeof directory.value[number];
const known = computed(() => available.value.filter((person): person is Student => !person.demo));
const legends = computed(() => known.value.filter(person => !!person.joinedAt)
  .sort((a, b) => a.joinedAt!.localeCompare(b.joinedAt!)).slice(0, 3));
const newcomers = computed(() => known.value.filter(person => !!person.joinedAt &&
  Date.now() - new Date(person.joinedAt).getTime() < 30 * 86_400_000)
  .sort((a, b) => b.joinedAt!.localeCompare(a.joinedAt!)).slice(0, 3));
const teams = computed(() => known.value.filter(person => person.lookingForTeam).slice(0, 4));
const peopleTags = computed(() => {
  const counts = new Map<string, number>();
  for (const person of available.value) {
    for (const tag of new Set(person.tags)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);
});
const joinedDate = new Intl.DateTimeFormat('ru', { month: 'long', year: 'numeric', timeZone: 'Europe/Moscow' });

watch(city, () => { direction.value = ''; course.value = null; campus.value = ''; onlyGroup.value = false; });
const programs = computed(() => [...new Set(available.value.map(person => person.program).filter(Boolean))]);
const sort = ref<'match' | 'course' | 'name'>('match');
const accountSkills = computed(() => new Set(String(account.value?.skills ?? '').toLowerCase().split(',').map(skill => skill.trim()).filter(Boolean)));
function sharedCount(person: Student) {
  return person.tags.filter(tag => accountSkills.value.has(tag.toLowerCase())).length;
}
function reason(person: Entry) {
  if ('sameGroup' in person && person.sameGroup) return 'Учитесь в одной группе';
  const shared = person.tags.filter(tag => accountSkills.value.has(tag.toLowerCase()));
  if (shared.length) return 'Общие навыки · ' + shared.slice(0, 3).join(', ');
  if (account.value?.program && person.program === account.value.program) return 'Одно направление обучения';
  return 'Учитесь в одном городе';
}
function relevance(person: Student) {
  return Number(!!person.sameGroup) * 8 + Number(!!account.value?.city && person.city === account.value.city) +
    Number(!!account.value?.program && person.program === account.value.program) * 2 + sharedCount(person) * 3;
}
const matches = computed(() => [...available.value]
  .filter((person): person is Student => !person.demo && relevance(person) > 0)
  .sort((a, b) => relevance(b) - relevance(a)).slice(0, 3));
const seniors = computed(() => [...available.value]
  .filter(person => (person.course ?? 0) >= 3)
  .sort((a, b) => (b.course ?? 0) - (a.course ?? 0)).slice(0, 3));
const results = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  return available.value.filter(person =>
    (!direction.value || direction.value === person.program) &&
    (!course.value || person.course === course.value) &&
    (!campus.value || ('campus' in person && person.campus === campus.value)) &&
    (!onlyGroup.value || ('sameGroup' in person && person.sameGroup)) &&
    [person.title, person.city, person.program, person.category, person.description, 'interests' in person ? person.interests : '', ...person.tags].join(' ').toLowerCase().includes(keyword)
  ).sort((a, b) => {
    if (sort.value === 'name') return a.title.localeCompare(b.title, 'ru');
    if (sort.value === 'course') return (b.course ?? 0) - (a.course ?? 0);
    return Number(!!a.demo) - Number(!!b.demo) || relevance(b) - relevance(a);
  });
});
const phrases = ['из своего кампуса', 'с похожими навыками', 'в команду проекта'];
const changingText = ref(phrases[0]);
const phraseIndex = ref(0);
const focused = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;
let motion: MediaQueryList | undefined;
function updateMotion() {
  clearInterval(timer);
  if (!motion || motion.matches || search.value.trim() || focused.value) return;
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      phraseIndex.value = (phraseIndex.value + 1) % phrases.length;
      changingText.value = phrases[phraseIndex.value];
    }
  }, 3200);
}
watch([search, focused], updateMotion);
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', updateMotion);
  updateMotion();
});
onBeforeUnmount(() => {
  clearInterval(timer);
  motion?.removeEventListener('change', updateMotion);
});
const chatError = ref('');
const opening = ref('');
async function message(person: Student) {
  if (opening.value) return;
  chatError.value = '';
  opening.value = person.id;
  try {
    const chat = await $fetch<{ id: number }>('/api/chats', { method: 'POST', body: { peer: Number(person.id) } });
    await navigateTo({ path: '/chats', query: { id: chat.id } });
  } catch { chatError.value = 'Не удалось открыть диалог.'; }
  finally { opening.value = ''; }
}
useHead({ title: 'Люди · ITHub Socialnet' });
</script>

<template>
  <div class="people-page">
    <header class="people-hero">
      <div class="people-orbit" aria-hidden="true"><i></i><i></i><i></i><span>Vue</span><span>Figma</span><span>TypeScript</span></div>
      <p class="people-location"><SvgIcon icon="icon-users" /> {{ city || 'Все города' }}</p>
      <h1>Найди людей <span class="sr-only">в ITHub</span><span class="phrase-window" aria-hidden="true"><Transition name="phrase"><strong :key="changingText">{{ changingText }}</strong></Transition></span></h1>
      <label class="people-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
        <input v-model="search" type="search" @focus="focused = true" @blur="focused = false" placeholder="Имя, направление или навык" aria-label="Поиск студентов">
      </label>
    </header>

    <nav class="people-pills" aria-label="Город">
      <NuxtLink class="campus-button" :to="{ path: '/communities', query: { city } }">Сообщества ↗</NuxtLink>
      <button :aria-pressed="city === ''" @click="city = ''">Все города</button>
      <button v-for="name in cities" :key="name" :aria-pressed="city === name" @click="city = name">{{ name }}</button>
    </nav>
    <p v-if="error" class="people-empty" role="alert">Каталог временно недоступен. <button @click="refresh()">Повторить</button></p>

    <div v-if="!search.trim()" class="people-shelves">
      <section>
        <h2>Вероятные знакомые</h2>
        <p>Совпадения по городу, направлению и навыкам</p>
        <div v-if="matches.length" class="people-shortlist recommendations">
          <article v-for="person in matches" :key="person.id">
            <NuxtLink :to="'/students/' + person.id">
              <span class="people-avatar" aria-hidden="true">{{ person.title.slice(0, 1) }}</span>
              <strong>{{ person.title }}</strong><small>{{ reason(person) }}</small>
            </NuxtLink>
            <button type="button" class="campus-button" :disabled="!!opening" @click="message(person)">Написать</button>
          </article>
        </div>
        <p v-else class="people-empty">{{ account ? 'Пока нет открытых профилей с совпадениями.' : 'Войди, чтобы увидеть студентов со схожими интересами.' }} <NuxtLink v-if="!account" to="/auth">Войти ↗</NuxtLink></p>
      </section>
      <section v-if="seniors.length">
        <h2>Старшие курсы</h2>
        <p>Студенты 3 курса и старше</p>
        <div v-if="seniors.length" class="people-shortlist">
          <NuxtLink v-for="person in seniors" :key="person.id" :to="'/students/' + person.id">
            <span class="people-avatar" aria-hidden="true">{{ person.title.slice(0, 1) }}</span>
            <strong>{{ person.title }}</strong><small>{{ person.course }} курс <template v-if="person.demo">· Демо</template></small>
          </NuxtLink>
        </div>
        <p v-else class="people-empty">В этом городе пока нет открытых профилей со старших курсов.</p>
      </section>
    </div>

    <p v-if="chatError" role="alert">{{ chatError }}</p>
    <div v-if="!search.trim() && (legends.length || newcomers.length || teams.length)" class="people-collections">
      <section v-if="legends.length" class="legends">
        <h2>Легенды кампуса</h2>
        <p>Первые участники с известной датой присоединения</p>
        <NuxtLink v-for="person in legends" :key="person.id" :to="'/students/' + person.id">
          <strong>{{ person.title }}</strong><small>В Socialnet с {{ joinedDate.format(new Date(person.joinedAt!)) }}</small>
        </NuxtLink>
      </section>
      <section v-if="newcomers.length" class="newcomers">
        <h2>Недавно в кампусе</h2>
        <NuxtLink v-for="person in newcomers" :key="person.id" :to="'/students/' + person.id">{{ person.title }} <span aria-hidden="true">↗</span></NuxtLink>
      </section>
      <section v-if="teams.length" class="teams">
        <h2>Ищут команду</h2>
        <NuxtLink v-for="person in teams" :key="person.id" :to="'/students/' + person.id">{{ person.title }} <span aria-hidden="true">↗</span></NuxtLink>
      </section>
    </div>

    <section class="people-results">
      <header><h2>{{ search.trim() ? 'Результаты поиска' : city ? 'Студенты · ' + city : 'Все студенты' }}</h2><span aria-live="polite">{{ results.length }}</span></header>
      <div class="people-filters">
        <nav class="people-pills" aria-label="Направление">
          <button :aria-pressed="direction === ''" @click="direction = ''">Все направления</button>
          <button v-for="program in programs" :key="program" :aria-pressed="direction === program" @click="direction = program">{{ program }}</button>
        </nav>
        <nav v-if="courses.length" class="people-pills" aria-label="Курс">
          <button :aria-pressed="course === null" @click="course = null">Все курсы</button>
          <button v-for="year in courses" :key="year" :aria-pressed="course === year" @click="course = year">{{ year }} курс</button>
        </nav>
        <nav v-if="campuses.length > 1 || account?.group" class="people-pills" aria-label="Кампус и группа">
          <button v-if="campuses.length > 1" :aria-pressed="!campus" @click="campus = ''">Все кампусы</button>
          <button v-for="name in campuses.length > 1 ? campuses : []" :key="name" :aria-pressed="campus === name" @click="campus = name">{{ name }}</button>
          <button v-if="account?.group" :aria-pressed="onlyGroup" @click="onlyGroup = !onlyGroup">Моя группа</button>
        </nav>
        <details class="people-sort">
          <summary>Сортировка</summary>
          <button v-for="option in [{ id: 'match', text: 'По совпадению' }, { id: 'course', text: 'Старшие курсы' }, { id: 'name', text: 'По имени' }] as const"
            :key="option.id" :aria-pressed="sort === option.id" @click="sort = option.id; ($event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open')">{{ option.text }}</button>
        </details>
      </div>
      <nav v-if="!search.trim() && peopleTags.length" class="people-pills" aria-label="Популярные навыки">
        <button v-for="[tag, count] in peopleTags" :key="tag" @click="search = tag">{{ tag }} · {{ count }}</button>
      </nav>
      <div v-if="results.length" class="people-grid">
        <NuxtLink v-for="person in results" :key="person.id" class="student-card" :to="'/students/' + person.id">
          <header><span class="people-avatar" aria-hidden="true">{{ person.title.slice(0, 1) }}</span><div><h3>{{ person.title }}</h3><p>{{ person.city || person.category }}<template v-if="person.course"> · {{ person.course }} курс</template><template v-if="person.demo"> · Демо</template></p></div><span aria-hidden="true">↗</span></header>
          <p v-if="person.description">{{ person.description }}</p>
          <div class="people-tags"><span v-if="person.program">{{ person.program }}</span><span v-for="tag in person.tags.slice(0, 4)" :key="tag">{{ tag }}</span></div>
        </NuxtLink>
      </div>
      <p v-else class="people-empty">По выбранным условиям никого не нашли.</p>
    </section>
  </div>
</template>

<style scoped lang="less">
.people-page { max-width: 1080px; margin: auto; overflow-wrap: anywhere; }
.people-hero { position: relative; isolation: isolate; overflow: hidden; border: 1px solid #d5ddc8; border-radius: 22px; background: linear-gradient(110deg, #f8f8ee, #e6edda); padding: clamp(16px, 4vw, 36px); }
.people-location { display: flex; align-items: center; gap: 7px; color: #35523c; font-weight: 850; }
.people-location svg, .people-search svg { width: 18px; height: 18px; flex: none; }
.people-hero h1 { margin: 8px 0 14px; font-size: clamp(31px, 6vw, 60px); line-height: 1.03; letter-spacing: -.06em; }
.people-hero h1 strong { display: block; min-height: 2.06em; color: #456447; }
@media (min-width: 600px) { .people-hero h1 strong { min-height: 1.04em; } }
.people-search { display: flex; align-items: center; gap: 8px; max-width: 430px; background: var(--campus-surface); border: 1px solid var(--campus-border); border-radius: 11px; padding: 0 10px; }
.people-search input { min-width: 0; width: 100%; min-height: 44px; }
.people-orbit { position: absolute; z-index: -1; right: 3%; top: -19%; width: 43%; aspect-ratio: 1; opacity: .63; }
.people-orbit i { position: absolute; inset: 14%; border: 1px solid #90ab82; border-radius: 34% 62%; transform: rotate(30deg); animation: float-ring 7s ease-in-out infinite alternate; }
.people-orbit i:nth-child(2) { inset: 22%; border-color: #b7a481; animation-delay: -2s; }
.people-orbit i:nth-child(3) { inset: 30%; border-color: #abbf91; animation-delay: -4s; }
@keyframes float-ring { to { transform: translate(-12px, 16px) rotate(58deg); } }
@media (prefers-reduced-motion: reduce) { .people-orbit i { animation: none; } }
.people-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-block: 10px; }
.people-pills button, .people-sort summary, .people-sort button { border: 1px solid var(--campus-border); background: var(--campus-surface); border-radius: 20px; min-height: 38px; padding: 6px 10px; font-weight: 750; cursor: pointer; }
.people-pills button[aria-pressed="true"], .people-sort button[aria-pressed="true"] { background: #e4ecd9; color: #35523c; border-color: #bdcdb0; }
.people-shelves { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 12px; margin-block: 20px; }
.people-shelves section { border: 1px solid var(--campus-border); border-radius: 15px; padding: 13px; background: var(--campus-surface); }
.people-shelves section > p { color: var(--campus-muted); font-size: 13px; margin-top: 4px; }
.people-empty { color: var(--campus-muted); padding: 10px 0; }
.people-empty a { color: var(--campus-accent); font-weight: 750; }
.people-shortlist { display: grid; gap: 6px; margin-top: 10px; }
.people-shortlist a { display: grid; grid-template-columns: 35px minmax(0, 1fr); align-items: center; gap: 0 8px; }
.people-shortlist .people-avatar { grid-row: span 2; }
.people-shortlist small { color: var(--campus-muted); }
.people-results > header { display: flex; align-items: center; gap: 8px; }
.people-results > header span { padding: 2px 7px; border-radius: 9px; background: #e4ecd9; color: #35523c; }
.people-filters { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 7px; margin-bottom: 10px; }
.people-sort { position: relative; }
.people-sort[open] { z-index: 3; }
.people-sort button { position: relative; display: block; width: 100%; margin-top: 5px; }
.people-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 245px), 1fr)); gap: 10px; }
.student-card { min-width: 0; padding: 13px; border-radius: 14px; border: 1px solid var(--campus-border); background: var(--campus-surface); }
.student-card:hover { border-color: var(--campus-accent); }
.student-card header { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; }
.student-card header p { color: var(--campus-muted); font-size: 12px; }
.student-card > p { margin: 9px 0; font-size: 14px; }
.people-avatar { display: grid; place-items: center; width: 35px; height: 35px; border-radius: 50%; background: #e7e1ed; color: #473c56; font-weight: 850; }
.people-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
.people-tags span { background: #edf0e3; color: #35523c; padding: 3px 6px; border-radius: 6px; font-size: 11px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }

.phrase-window { position: relative; display: block; min-height: 2.06em; overflow: hidden; }
.phrase-window > strong { position: absolute; inset: 0; }
@media (min-width: 760px) { .phrase-window { min-height: 1.06em; } }
.phrase-enter-active, .phrase-leave-active { transition: transform 280ms cubic-bezier(.2,.8,.2,1); }
.phrase-enter-from { transform: translateY(100%); }
.phrase-leave-to { transform: translateY(-100%); }
.people-orbit span { position: absolute; padding: 5px 9px; border-radius: 20px; color: #35523c; background: #f9fbef; border: 1px solid #c6d3b6; font-size: 11px; font-weight: 850; animation: float-ring 7s ease-in-out infinite alternate; }
.people-orbit span:nth-of-type(1) { top: 27%; left: 36%; }
.people-orbit span:nth-of-type(2) { top: 59%; left: 54%; animation-delay: -3s; }
.people-orbit span:nth-of-type(3) { top: 42%; left: 5%; animation-delay: -5s; }
@media (max-width: 580px) { .people-orbit span { display: none; } }
@media (prefers-reduced-motion: reduce) { .people-orbit span { animation: none; } .phrase-enter-active, .phrase-leave-active { transition: none; } }
.recommendations { grid-template-columns: repeat(auto-fit, minmax(min(100%, 164px), 1fr)); }
.recommendations article { display: grid; align-content: space-between; gap: 7px; padding: 9px; border: 1px solid var(--campus-border); border-radius: 10px; }
.recommendations article > button { justify-self: start; }
.people-collections { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: 10px; margin-block: 18px; }
.people-collections section { padding: 13px; border-radius: 16px; border: 1px solid var(--campus-border); background: var(--campus-surface); }
.people-collections .legends { background: #f2e7d4; }
.people-collections .teams { background: #e6eddc; }
.people-collections a { display: block; padding-block: 6px; border-top: 1px solid var(--campus-border); }
.people-collections small { display: block; color: var(--campus-muted); }
</style>
