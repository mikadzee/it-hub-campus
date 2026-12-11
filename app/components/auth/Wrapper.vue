<template>
  <section class="auth-wrapper">
    <div class="auth-stories"><CampusStories /></div>

    <div class="content">
      <NuxtLink class="auth-brand" to="/">ITHub <span>Socialnet</span></NuxtLink>

      <Login v-if="isLogin"/>
      <Register v-if="!isLogin"/>

      <button type="button" class="hint" @click="isLogin = !isLogin">
        {{isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}} <span>{{ isLogin ? 'Регистрация' : 'Войти' }}</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import Register from "~/components/auth/forms/Register.vue";

import Login from "~/components/auth/forms/Login.vue";

const isLogin = ref(false);
</script>
<style lang="less" src="./wrapper.less"></style>
