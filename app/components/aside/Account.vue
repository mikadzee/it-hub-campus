<script setup lang="ts">
import SvgIcon from "~/components/shared/SvgIcon.vue";

const { data } = await useCampusAccount();
</script>

<template>
  <nav class="account" aria-label="Аккаунт">
    <NuxtLink v-if="data?.account?.role === 'admin'" class="link-aside" to="/admin">
      <SvgIcon icon="icon-admin" />
      <span>Управление</span>
    </NuxtLink>
    <NuxtLink class="link-aside" to="/profile">
      <SvgIcon icon="icon-profile" />
      <span>Профиль</span>
    </NuxtLink>
    <NuxtLink class="link-aside" to="/settings">
      <SvgIcon icon="icon-settings" />
      <span>Настройки</span>
    </NuxtLink>
    <NuxtLink v-if="!data?.account" class="link-aside" to="/auth">
      <span>Вход и регистрация</span>
    </NuxtLink>
  </nav>
</template>

<style lang="less" scoped src="./account.less" />
