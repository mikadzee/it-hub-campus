<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
const { data: session } = await useCampusAccount();
useHead({ title: 'Создать проект · IThub Socialnet' });
</script>
<template>
  <div class="v9-create-page">
    <NuxtLink to="/projects" class="v4-link v9-create-back"><SvgIcon icon="icon-arrow-left" class="campus-link-arrow" aria-hidden="true" /> Все проекты</NuxtLink>
    <header class="v9-create-hero">
      <div class="v9-create-copy"><p>Твоя идея · Твоя команда</p><h1>Создай проект,<br>который меняет всё.</h1><p>Расскажи о своей идее, покажи результат и найди единомышленников.</p></div>
      <div class="v9-create-visual"><img src="/images/campus-v4/3184432.jpg" alt="Совместная работа над проектом"><svg class="v9-create-star" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><path d="M50 0 62 34 100 50 62 62 50 100 36 62 0 50 36 36Z"/></svg><svg class="v9-create-orbit" viewBox="0 0 180 120" fill="none" stroke="currentColor" stroke-width="12" aria-hidden="true"><ellipse cx="90" cy="60" rx="72" ry="31" transform="rotate(-25 90 60)"/><ellipse cx="90" cy="60" rx="72" ry="31" transform="rotate(25 90 60)"/></svg><span class="v9-create-label">От идеи к продукту</span></div>
    </header>
    <CampusOpportunityForm v-if="session?.account" catalog="projects" studio @cancel="navigateTo('/projects')" @saved="id => navigateTo('/projects/'+id)"/>
    <section v-else class="v4-panel v4-stack"><h2>Войди, чтобы создать проект</h2><NuxtLink to="/auth?next=/projects/create" class="v4-button primary">Войти</NuxtLink></section>
  </div>
</template>
