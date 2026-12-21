<script setup lang="ts">
import Register from '~/components/auth/forms/Register.vue';
import Login from '~/components/auth/forms/Login.vue';
const destination = useAuthDestination();
const isLogin = ref(!!destination.value);
</script>
<template>
  <section class="v4-auth">
    <div class="v4-auth-form">
      <NuxtLink class="v4-brand" to="/"><span>it</span><strong>IThub Socialnet</strong></NuxtLink>
      <Login v-if="isLogin" /><Register v-else />
      <p class="v4-inline">{{ isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?' }} <button type="button" class="v4-button" @click="isLogin = !isLogin">{{ isLogin ? 'Зарегистрироваться' : 'Войти' }}</button></p>
    </div>
    <aside class="v4-auth-visual">
      <img src="/images/campus-v4/3184325.jpg" alt="" decoding="async">
      <div><h1>Возможности твоего кампуса</h1><p>Мероприятия, студенческие команды, клубы и первая практика.</p></div>
    </aside>
  </section>
</template>
<style lang="less" scoped>
.v4-auth { min-height:100dvh; display:grid; grid-template-columns:minmax(0, 5fr) minmax(0, 6fr); color:var(--v4-ink); background:var(--v4-bg); color-scheme:light; }
.v4-auth-form { display:grid; align-content:center; width:min(100%, 495px); margin:auto; padding:24px; gap:18px; }
.v4-auth-form :deep(label:not(.campus-checkbox)) { display:grid; gap:5px; }
.v4-auth-form :deep(input:not([type=checkbox]):not([role=combobox])), .v4-auth-form :deep(select) { width:100%; min-height:40px; padding:8px 10px; background:#fff; color:var(--v4-ink); border:1px solid var(--v4-line); border-radius:8px; }
.v4-auth-form :deep(form button[type=submit]) { background:var(--v4-primary); color:#fff; }
.v4-auth-form :deep(.registration .text h2) { color:var(--v4-ink); }
.v4-auth-visual { position:relative; isolation:isolate; display:grid; align-items:end; min-height:600px; margin:16px; overflow:hidden; padding:32px; border-radius:18px; color:#fff; background:#37234b; }
.v4-auth-visual img,.v4-auth-visual::after { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; z-index:-1; }
.v4-auth-visual::after { content:''; background:linear-gradient(transparent,#251836e8); }
.v4-auth-visual h1 { font-size:clamp(23px,3vw,40px); letter-spacing:-.04em; }
@media(max-width:720px) { .v4-auth { grid-template-columns:1fr; } .v4-auth-visual { display:none; } .v4-auth-form { padding:18px; } }
</style>
