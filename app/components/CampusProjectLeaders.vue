<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import type { RankedProject } from '#shared/opportunities';
defineProps<{ items: RankedProject[]; pending?: boolean; failed?: boolean; home?: boolean }>();
const points = new Intl.PluralRules('ru');
const pointLabel = (score:number) => ({one:'балл',few:'балла',many:'баллов',other:'балла',zero:'баллов',two:'балла'})[points.select(score)];
const covers = ['/images/campus-v4/1181244.jpg','/images/campus-v4/196644.jpg','/images/campus-v4/265087.jpg'];
</script>
<template>
  <section class="v5-leaders">
    <div class="v5-section-heading"><div class="v6-rank-heading"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 29c-6 0-10-4-10-10 0-5 4-9 5-13 1 4 3 6 5 7 3-4 3-8 3-10 5 5 8 10 8 16 0 6-5 10-11 10Z"/><path d="M16 29c-3 0-5-2-5-5 0-3 3-6 5-8 0 3 5 5 5 8 0 3-2 5-5 5Z"/></svg><div><h2>Проекты в центре внимания</h2><p class="v4-muted">2 за поддержку · 3 за уникального комментатора · 5 за участника команды</p></div></div><NuxtLink v-if="home" to="/projects" class="v4-button">Все проекты <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div>
    <p v-if="pending" class="v4-panel v4-skeleton">Загружаем проекты…</p>
    <p v-else-if="failed" class="v4-panel">Рейтинг временно недоступен. <NuxtLink to="/projects" class="v4-link">Каталог</NuxtLink></p>
    <div v-else-if="!items.length" class="v6-rank-empty"><div class="v6-rank-editorial"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 43c-9 0-15-6-15-15 0-7 6-13 8-20 1 5 4 8 7 10 4-5 5-10 5-15 7 7 11 15 11 25 0 9-7 15-16 15Z"/><path d="M24 43c-4 0-8-4-8-8 0-5 4-9 8-12 0 4 8 8 8 12 0 4-4 8-8 8Z"/></svg><div><h3>Первое место свободно</h3><p>Представь свой проект и получи поддержку студентов.</p><NuxtLink to="/projects/create" class="v4-button primary">Создать проект <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></div><div class="v6-rank-slots"><div v-for="n in 3" :key="n"><strong>0{{n}}</strong><span>Ожидает проект</span><span>—</span></div></div></div>
    <div v-else class="v5-ranking-grid v6-ranking">
      <article v-for="(entry,index) in items.slice(0,3)" :key="entry.project.id" class="v5-rank-card">
        <NuxtLink :to="'/projects/'+entry.project.id" class="v5-rank-cover"><img :src="entry.project.photo || covers[index]" alt="" loading="lazy"><span class="v5-rank-number">{{ entry.rank ? String(entry.rank).padStart(2,'0') : '—' }}</span><span class="v5-rank-score" v-if="entry.rank"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22c-4 0-7-3-7-7 0-4 3-6 4-9 1 2 2 3 3 3 2-3 2-5 2-7 4 3 6 8 6 13 0 4-4 7-8 7Z"/><path d="M12 22c-2 0-4-2-4-4 0-2 2-4 4-6 0 2 4 4 4 6 0 2-2 4-4 4Z"/></svg> {{ entry.score }} {{ pointLabel(entry.score) }}</span><span v-else class="v5-rank-score">Без оценок</span><small v-if="!entry.project.photo">Тематическая иллюстрация</small></NuxtLink>
        <div class="v5-rank-body"><span class="v4-muted">{{ entry.project.category }} · <NuxtLink v-if="entry.project.owner" :to="'/profile/'+entry.project.owner">{{entry.project.author || 'Автор'}}</NuxtLink><span v-else>Студенческий проект</span></span><h3><NuxtLink :to="'/projects/'+entry.project.id">{{ entry.project.title }} <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></h3><p>{{ entry.project.description }}</p><div class="v4-inline"><span v-for="tag in entry.project.tags.slice(0,3)" :key="tag" class="v4-badge">{{ tag }}</span></div></div>
      </article>
    </div>
    <NuxtLink v-if="home && items.length" to="/projects" class="v4-button v5-all-projects">Смотреть все проекты <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink>
  </section>
</template>
