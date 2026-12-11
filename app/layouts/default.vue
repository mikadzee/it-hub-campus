<script setup lang="ts">
import { pages } from '~/constants/navigation';

const route = useRoute();
const section = computed(() => {
  const parent = '/' + (route.path.split('/')[1] || '');
  if (parent === '/') return 'Лента';
  return pages.find(page => page.path === parent)?.name ?? ({
    '/profile': 'Профиль', '/settings': 'Настройки', '/admin': 'Управление',
  } as Record<string, string>)[parent] ?? '';
});
</script>

<template>
  <div class="app-layout">
    <Aside />
    <main class="container-app app-content">
      <SocialHeader :section="section" />
      <slot />
    </main>
    <CampusMobileNav />
  </div>
</template>

<style lang="less" scoped src="./default.less"></style>
