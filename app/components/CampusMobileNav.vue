<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
const route = useRoute();
const links = [
  { to: '/', label: 'Лента', icon: 'icon-home' },
  { to: '/students', label: 'Люди', icon: 'icon-users' },
  { to: '/chats', label: 'Чаты', icon: 'icon-chat' },
  { to: '/profile', label: 'Профиль', icon: 'icon-profile' },
];
function currentSection(path: string) {
  return route.path === path || (path !== '/' && route.path.startsWith(path + '/')) || (path === '/profile' && route.path === '/settings');
}
</script>

<template>
  <nav class="mobile-dock" aria-label="Разделы Socialnet">
    <NuxtLink v-for="link in links.slice(0, 2)" :key="link.to" :to="link.to" class="mobile-dock-tab"
      :aria-current="currentSection(link.to) ? (route.path === link.to ? 'page' : 'location') : undefined">
      <span class="dock-icon"><SvgIcon :icon="link.icon" aria-hidden="true" /></span>
      <span>{{ link.label }}</span>
    </NuxtLink>
    <CampusCreateMenu dock />
    <NuxtLink v-for="link in links.slice(2)" :key="link.to" :to="link.to" class="mobile-dock-tab"
      :aria-current="currentSection(link.to) ? (route.path === link.to ? 'page' : 'location') : undefined">
      <span class="dock-icon"><SvgIcon :icon="link.icon" aria-hidden="true" /></span>
      <span>{{ link.label }}</span>
    </NuxtLink>
  </nav>
</template>

<style scoped lang="less">
.mobile-dock { display: none; }
@media (max-width: 700px) {
  .mobile-dock {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: center;
    position: fixed;
    z-index: 30;
    inset: auto 0 0;
    padding: 5px 8px calc(5px + env(safe-area-inset-bottom));
    background: var(--campus-surface);
    border-top: 1px solid var(--campus-border);
    & > .mobile-dock-tab {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 3px;
      min-height: 52px;
      color: var(--campus-muted);
      font-size: 11px;
      font-weight: 750;
      text-decoration: none;
      &:focus-visible { outline-offset: -2px; border-radius: 10px; }
      &[aria-current] { color: #254c36; font-weight: 850; }
      &[aria-current] > .dock-icon { background: #dcebd8; box-shadow: inset 0 0 0 1px #bdd1b8; }
    }
    & .dock-icon {
      display: grid;
      place-items: center;
      width: 42px;
      height: 28px;
      border-radius: 9px;
      & > .icon { width: 20px; height: 20px; }
    }

  }
}
</style>
