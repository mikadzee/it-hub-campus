<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';

defineProps<{ section?: string }>();
const route = useRoute();
const search = ref('');
const dialog = ref<HTMLDialogElement>();
const searchButton = ref<HTMLButtonElement>();
watch(() => route.query.q, query => {
  search.value = typeof query === 'string' ? query : '';
}, { immediate: true });

async function findStudents() {
  const query = search.value.trim();
  dialog.value?.close();
  await navigateTo({ path: '/students', query: query ? { q: query } : {} });
}
</script>

<template>
  <header class="social-header">
    <div class="mobile-header-title">
      <NuxtLink class="social-wordmark" to="/">ITHub <span>Socialnet</span></NuxtLink>
      <span v-if="section" class="mobile-header-section">{{ section }}</span>
    </div>
    <nav v-if="section" class="desktop-breadcrumb" aria-label="Текущий раздел">
      <NuxtLink to="/">Кампус</NuxtLink><span aria-hidden="true">/</span><strong aria-current="location">{{ section }}</strong>
    </nav>
    <div class="header-actions">
      <button ref="searchButton" class="header-icon" type="button" aria-label="Поиск студентов" aria-haspopup="dialog" @click="dialog?.showModal()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>
      </button>
      <NuxtLink class="header-icon" to="/notifications" aria-label="Уведомления"><SvgIcon icon="icon-bell" /></NuxtLink>
    </div>

    <dialog ref="dialog" class="social-search-dialog" aria-label="Поиск студентов" @close="searchButton?.focus()" @click.self="dialog?.close()">
      <form class="social-search" role="search" @submit.prevent="findStudents">
        <header><label for="student-search">Найти студента</label><button type="button" aria-label="Закрыть поиск" @click="dialog?.close()">×</button></header>
        <input id="student-search" v-model="search" type="search" placeholder="Имя или навык" autofocus>
        <button class="campus-button primary" type="submit">Найти</button>
      </form>
    </dialog>
  </header>
</template>
