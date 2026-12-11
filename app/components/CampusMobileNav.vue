<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
const { data } = await useCampusAccount();
const links = [
  { to: '/', label: 'Лента', icon: 'icon-home' },
  { to: '/students', label: 'Люди', icon: 'icon-users' },
  { to: '/chats', label: 'Чаты', icon: 'icon-chat' },
  { to: '/profile', label: 'Профиль', icon: 'icon-profile' },
];
</script>

<template>
  <nav class="mobile-dock" aria-label="Разделы Socialnet">
    <NuxtLink v-for="link in links.slice(0, 2)" :key="link.to" :to="link.to">
      <SvgIcon :icon="link.icon" /><span>{{ link.label }}</span>
    </NuxtLink>
    <NuxtLink class="compose-link" :to="data?.account ? '/?compose=1' : '/auth'" aria-label="Создать публикацию">+</NuxtLink>
    <NuxtLink v-for="link in links.slice(2)" :key="link.to" :to="link.to">
      <SvgIcon :icon="link.icon" /><span>{{ link.label }}</span>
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
    & > a {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 4px;
      min-height: 48px;
      color: var(--campus-muted);
      font-size: 10px;
      font-weight: 750;
      &.is-active { color: var(--campus-accent); }
      & > .icon { width: 21px; height: 21px; }
    }
    & > .compose-link {
      justify-self: center;
      width: 46px;
      min-height: 46px;
      border-radius: 50%;
      background: #232720;
      color: white;
      font-size: 26px;
      font-weight: 500;
    }
  }
}
</style>
