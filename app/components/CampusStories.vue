<script setup lang="ts">
const visibleShare = 0.35;
const slides = [
  {
    label: 'Студенческая жизнь',
    title: 'Как начинается учебный год в ITHub',
    description: 'Квест для первокурсников, студенческие баттлы и вечеринка вместо линейки.',
    image: 'https://ithub.ru/wp-content/uploads/2026/09/p1010038-549.png',
    source: 'https://ithub.ru/1-sentyabrya-kotoroe-vy-eshhyo-ne-videli-ili-kak-nachinaetsya-uchebnyj-god-v-ithub/',
  },
  {
    label: 'Хакатоны',
    title: 'Серебро на хакатоне Политеха',
    description: 'Команда кафедры программирования заняла второе место на хакатоне Московского Политеха.',
    image: 'https://ithub.ru/wp-content/uploads/2026/04/7078ca92-7c1a-4f62-be5f-96dec24c8102-1024x767.jpg',
    source: 'https://ithub.ru/serebro-nashe-studenty-ithub-pokorili-hakaton-moskovskogo-politeha/',
  },
  {
    label: 'Дизайн и технологии',
    title: 'Что придумали на VIZAI',
    description: 'Студенческие команды разработали ребрендинг знакомых сервисов с помощью ИИ и защитили идеи перед жюри.',
    image: 'https://ithub.ru/wp-content/uploads/2026/06/88693365-1c56-444d-990d-b756b142abd1-1.jpg',
    source: 'https://ithub.ru/ii-kreativ-i-realnye-kejsy-itogi-hakatona-vizai/',
  },
];
const active = ref(0);
const slide = computed(() => slides[active.value]!);
const preview = ref<HTMLDialogElement>();
const photoButton = ref<HTMLButtonElement>();
const photo = ref<HTMLImageElement>();
const loadedPhoto = ref('');

function rememberPhoto() {
  if (photo.value?.naturalWidth) loadedPhoto.value = slide.value.image;
}
onMounted(rememberPhoto);

const carousel = ref<HTMLElement>();
const paused = ref(false);
const hovered = ref(false);
const focused = ref(false);
const inView = ref(false);
const pageVisible = ref(true);
const previewOpen = ref(false);
const canRotate = computed(() => inView.value && pageVisible.value && !paused.value && !hovered.value && !focused.value && !previewOpen.value);
let timer: ReturnType<typeof setTimeout> | undefined;
let observer: IntersectionObserver | undefined;
let motion: MediaQueryList | undefined;

function move(step: number) {
  active.value = (active.value + step + slides.length) % slides.length;
}
function updateVisibility() {
  pageVisible.value = !document.hidden;
}
function applyMotionPreference() {
  paused.value = !!motion?.matches;
}
function updateFocus(event: FocusEvent) {
  focused.value = !!(event.relatedTarget instanceof Node && carousel.value?.contains(event.relatedTarget));
}
function openPreview() {
  preview.value?.showModal();
  previewOpen.value = !!preview.value?.open;
}
function closePreview() {
  previewOpen.value = false;
  photoButton.value?.focus();
}

watch([active, canRotate], ([, running]) => {
  clearTimeout(timer);
  if (running) timer = setTimeout(() => move(1), 6500);
});
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)');
  applyMotionPreference();
  motion.addEventListener('change', applyMotionPreference);
  updateVisibility();
  document.addEventListener('visibilitychange', updateVisibility);
  observer = new IntersectionObserver(([entry]) => {
    inView.value = (entry?.intersectionRatio ?? 0) >= visibleShare;
  }, { threshold: visibleShare });
  if (carousel.value) observer.observe(carousel.value);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  observer?.disconnect();
  motion?.removeEventListener('change', applyMotionPreference);
  document.removeEventListener('visibilitychange', updateVisibility);
});
</script>

<template>
  <section ref="carousel" class="stories" aria-label="Истории ITHub"
    @mouseenter="hovered = true" @mouseleave="hovered = false" @focusin="focused = true" @focusout="updateFocus"
    @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
    <div class="story" :aria-live="canRotate ? 'off' : 'polite'">
      <div class="story-media">
        <picture :key="slide.image">
          <source media="(min-width: 1000px)" :srcset="slide.image">
          <img ref="photo" alt="" referrerpolicy="no-referrer"
            @load="rememberPhoto" @error="($event.target as HTMLImageElement).hidden = true">
        </picture>
        <button v-if="loadedPhoto === slide.image" ref="photoButton" class="photo-open" type="button" aria-haspopup="dialog" @click="openPreview">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/></svg>
          Открыть фото
        </button>
      </div>
      <div class="story-copy">
        <p class="story-label">{{ slide.label }}</p>
        <h2>{{ slide.title }}</h2>
        <p>{{ slide.description }}</p>
        <a class="story-source" :href="slide.source" referrerpolicy="no-referrer">Читать на сайте ITHub</a>
      </div>
    </div>
    <div class="story-controls">
      <button class="story-arrow" type="button" aria-label="Предыдущий слайд" @click="move(-1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>
      </button>
      <div class="story-progress" role="group" aria-label="Выбор слайда">
        <button v-for="(item, index) in slides" :key="item.title" type="button"
          :aria-label="'Слайд ' + (index + 1) + ': ' + item.title" :aria-pressed="active === index" @click="active = index"><span /></button>
      </div>
      <button class="story-arrow" type="button" aria-label="Следующий слайд" @click="move(1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>
      </button>
      <button class="story-arrow story-playback" type="button" :aria-label="paused ? 'Включить автопрокрутку' : 'Приостановить автопрокрутку'" @click="paused = !paused">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paused ? 'm9 6 9 6-9 6z' : 'M9 6v12m6-12v12'"/></svg>
      </button>
    </div>
    <dialog ref="preview" class="photo-preview" aria-labelledby="preview-title" @keydown.left.stop @keydown.right.stop @close="closePreview" @click.self="preview?.close()">
      <figure>
        <header><h2 id="preview-title">{{ slide.title }}</h2><button type="button" aria-label="Закрыть фото" autofocus @click="preview?.close()">×</button></header>
        <img v-if="loadedPhoto === slide.image" :src="loadedPhoto" alt="" referrerpolicy="no-referrer">
        <p v-else role="status">Загружаем фото…</p>
        <figcaption><a :href="slide.source" referrerpolicy="no-referrer">Фото ITHub</a></figcaption>
      </figure>
    </dialog>
  </section>
</template>

<style scoped lang="less">
.stories {
  position: relative;
  overflow: hidden;
  border-radius: 20px;
  background: #232c18;
  color: #c3e0ce;
}
.story {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 3fr);
  min-height: clamp(390px, 34vw, 520px);
}
.story-media {
  position: relative;
  min-height: 100%;
  background: #344a3c url('/images/logos/campus-logo.svg') center / clamp(90px, 16%, 140px) no-repeat;
  & img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  & img[hidden] { display: none; }
}
.story-copy {
  display: grid;
  align-content: center;
  justify-items: start;
  gap: 10px;
  padding: clamp(20px, 2.7vw, 42px);
  padding-bottom: clamp(64px, 5vw, 80px);
  & > h2 { font-size: clamp(27px, 2.85vw, 49px); line-height: 1.06; letter-spacing: -.06em; text-wrap: balance; }
  & > p { max-width: 39ch; color: #bedbc8; line-height: 1.55; }
  & > .story-label { font-size: 13px; font-weight: 800; }
}
.story-source { min-height: 44px; display: inline-flex; align-items: center; padding: 8px 13px; border: 1px solid #534160; border-radius: 9px; font-size: 13px; font-weight: 800; }
.story-source:hover { background: #1d2614; }
.story-controls { position: absolute; inset: auto clamp(12px, 2vw, 32px) 12px auto; display: flex; align-items: center; gap: 5px; }
.story-arrow { display: grid; place-items: center; width: 38px; height: 38px; border: 1px solid #534160; border-radius: 50%; }
.story-arrow:hover { background: #1d2614; }
.story-arrow svg { width: 18px; height: 18px; }
.story-progress { display: flex; align-items: center; }
.story-progress button { display: grid; align-items: center; width: 28px; min-height: 38px; padding-inline: 5px; }
.story-progress span { height: 4px; border-radius: 4px; background: #8d9f90; }
.story-progress button:hover span, .story-progress [aria-pressed="true"] span { background: #315d43; }
.story-playback { margin-inline-start: 5px; }

.photo-open {
  position: absolute;
  inset: auto auto 14px 14px;
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding-inline: 10px;
  border-radius: 8px;
  background: #202c26;
  color: #fff;
  font-size: 12px;
  font-weight: 750;
  & > svg { width: 17px; height: 17px; }
  &:hover { background: #315d43; }
  &:focus-visible { outline-color: #3d3046; }
}
.photo-preview {
  max-width: min(940px, calc(100vw - 32px));
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 0;
  border: 1px solid var(--campus-border);
  border-radius: 16px;
  background: var(--campus-surface);
  color: var(--campus-text);
  &::backdrop { background: #151c18dc; }
  & figure { margin: 0; }
  & img { max-height: 76dvh; width: auto; margin: auto; object-fit: contain; }
  & header { display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 8px 12px 8px 16px; }
  & h2 { font-size: 16px; }
  & button { min-width: 44px; min-height: 44px; border-radius: 8px; font-size: 24px; }
  & button:hover { background: var(--campus-bg); }
  & figcaption, & p { padding: 10px 16px; color: var(--campus-muted); font-size: 13px; }
  & a:hover { text-decoration: underline; }
}

@media (max-width: 700px) {
  .story { grid-template-columns: 1fr; }
  .story-media { min-height: 0; aspect-ratio: 16 / 9; }
  .story-copy { min-height: 208px; }
}
</style>
