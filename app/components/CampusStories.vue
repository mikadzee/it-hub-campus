<script setup lang="ts">
const slides = [
  { label: 'Кампус · Ставрополь', title: 'Как открывался IThub', description: 'На первом дне открытых дверей будущие студенты познакомились с направлениями колледжа и посетили мастер-классы.', image: 'https://ithub.ru/vardata/modules/news/files/1/315/news_file_315_6479ded74af68.png', source: 'https://ithub.ru/news/315', credit: 'Фото: IThub' },
  { label: 'Студенческая жизнь', title: 'Кого называют хабсами?', description: 'Так колледж называет своих студентов. На посвящении первокурсникам вручают студенческие билеты.', image: 'https://static.tildacdn.com/tild3631-3338-4633-b136-383939666462/N6bFWAZSjoFYOXfOmjiy.jpg', source: 'https://stavropol.ithub.ru/tpost/uskm2g3ji1-posvyaschenie-v-habsi', credit: 'Фото: IThub Ставрополь' },
  { label: 'Совет первокурснику', title: 'Найди команду для проекта', description: 'Добавь навыки в профиль и посмотри, какие команды открыты к новым участникам.', image: 'https://static.tildacdn.com/tild3163-6130-4863-b563-333134373031/UNQN5aZyGqrJ3SuR6xBK.jpg', source: 'https://stavropol.ithub.ru/tpost/uskm2g3ji1-posvyaschenie-v-habsi', credit: 'Фото: IThub Ставрополь', action: '/projects' },
];
const active = ref(0);
const slide = computed(() => slides[active.value]!);
function move(step: number) {
  active.value = (active.value + step + slides.length) % slides.length;
}
</script>

<template>
  <section class="stories" aria-label="Истории ITHub" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
    <div :key="active" class="story" aria-live="polite">
      <img :src="slide.image" alt="" referrerpolicy="no-referrer" @error="($event.target as HTMLImageElement).hidden = true">
      <div class="story-copy">
        <p>{{ slide.label }}</p>
        <h2>{{ slide.title }}</h2>
        <p>{{ slide.description }}</p>
        <NuxtLink v-if="slide.action" :to="slide.action">Открыть проекты ↗</NuxtLink>
        <a :href="slide.source">{{ slide.credit }} ↗</a>
      </div>
    </div>
    <div class="story-controls">
      <button type="button" aria-label="Предыдущий слайд" @click="move(-1)">←</button>
      <div class="story-progress">
        <button v-for="(item, index) in slides" :key="item.title" type="button" :aria-label="item.title" :aria-pressed="active === index" @click="active = index"><span /></button>
      </div>
      <button type="button" aria-label="Следующий слайд" @click="move(1)">→</button>
    </div>
  </section>
</template>

<style scoped>
.stories { position: relative; overflow: hidden; border: 1px solid #55415b; border-radius: 14px; background: #261b2c; color: #fff; }
.story { position: relative; isolation: isolate; display: grid; align-items: end; min-height: 340px; height: 100%; }
.story img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.story::after { position: absolute; inset: 0; z-index: -1; content: ''; background: linear-gradient(0deg,#171019 7%,#171019bd 38%,transparent 86%); }
.story-copy { display: grid; gap: 8px; padding: 22px 24px 68px; max-width: 600px; }
.story-copy h2 { font-size: clamp(26px,4vw,48px); line-height: 1; letter-spacing: -.05em; }
.story-copy p { font-size: 13px; }
.story-copy a { color: #e8bbff; font-size: 12px; width: fit-content; }
.story-controls { position: absolute; inset: auto 16px 10px; display: flex; align-items: center; gap: 10px; }
.story-controls button { min-width: 44px; height: 44px; color: white; }
.story-controls > button { border: 1px solid #8a7591; border-radius: 50%; background: #211726; }
.story-progress { display: flex; flex: 1; gap: 6px; }
.story-progress button { flex: 1; min-width: 0; }
.story-progress span { display: block; height: 3px; background: #b6a8bc; }
.story-progress [aria-pressed="true"] span { background: #e9b4ff; }
</style>
