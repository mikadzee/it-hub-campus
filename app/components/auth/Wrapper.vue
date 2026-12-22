<script setup lang="ts">
import Register from '~/components/auth/forms/Register.vue';
import Login from '~/components/auth/forms/Login.vue';
const destination = useAuthDestination();
const isLogin = ref(!!destination.value);
</script>
<template>
  <main class="auth-shell">
    <section class="auth-card">
      <aside class="auth-scene" aria-label="Дружелюбный персонаж приветствует тебя в кампусе">
        <ClientOnly><AuthMascotScene /></ClientOnly>
        <div class="scene-caption"><span>ТВОЁ СООБЩЕСТВО</span><h1>Знакомься.<br>Создавай.<br>Расти.</h1></div>
      </aside>
      <div class="auth-content">
        <NuxtLink class="auth-logo" to="/" aria-label="ITHub Socialnet — на главную"><span class="logo-mark"><i></i><i></i><i></i></span><strong>ITHUB<br><small>SOCIALNET</small></strong></NuxtLink>
        <Login v-if="isLogin" /><Register v-else />
        <p class="auth-switch">{{ isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?' }} <button type="button" @click="isLogin = !isLogin">{{ isLogin ? 'Зарегистрироваться' : 'Войти' }}</button></p>
      </div>
    </section>
  </main>
</template>
<style scoped>
.auth-shell{min-height:100dvh;display:grid;place-items:center;padding:32px;background:radial-gradient(ellipse at 12% 18%,#fff 0,transparent 27%),radial-gradient(ellipse at 92% 84%,#fff 0,transparent 26%),#cce8f8;color:#211d30; color-scheme:light}
.auth-card{width:min(1120px,100%);min-height:650px;display:grid;grid-template-columns:1fr 1fr;background:#fff;border-radius:22px;padding:10px;box-shadow:0 18px 55px #4e829d40}
.auth-scene{position:relative;overflow:hidden;border-radius:14px;min-height:630px;background:radial-gradient(ellipse at 20% 12%,#fff 0%,transparent 30%),radial-gradient(ellipse at 80% 34%,#f8fcff 0%,transparent 30%),linear-gradient(#8ecbf4 0%,#d1ebfa 75%,#83ad64 76%,#496f44 100%)}.scene-art{position:absolute;inset:0;overflow:hidden}.scene-art img{width:100%;height:100%;object-fit:cover}.pupil{position:absolute;top:44.2%;width:7.3%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 23%,#fff 0 7%,#668bb3 8% 13%,#19283a 30%,#080d19 73%);box-shadow:0 2px 3px #0005;transition:transform .15s ease-out}.pupil.left{left:36.4%}.pupil.right{left:56%}.scene-caption{position:absolute;bottom:32px;left:32px;color:#fff;text-shadow:0 2px 14px #182b36a3}.scene-caption span{font-size:11px;font-weight:800;letter-spacing:.14em}.scene-caption h1{font-size:clamp(34px,4vw,55px);font-weight:900;line-height:.96;letter-spacing:-.05em;margin:10px 0 0}
.auth-content{width:min(100%,440px);padding:38px 28px;margin:auto;display:grid;gap:22px}.auth-logo{display:flex;align-items:center;justify-content:center;gap:9px;color:#241a35;text-decoration:none;font-size:13px;letter-spacing:-.04em;line-height:1}.auth-logo small{font-size:9px;letter-spacing:.12em}.logo-mark{width:40px;height:40px;border-radius:13px;background:#9900d7;display:flex;align-items:center;justify-content:center;gap:3px;transform:rotate(-8deg)}.logo-mark i{width:5px;height:17px;border-radius:4px;background:white}.logo-mark i:nth-child(2){height:24px}.auth-switch{text-align:center;font-size:14px;color:#777}.auth-switch button{border:0;background:none;color:#8600b7;font-weight:700;cursor:pointer}.auth-content :deep(label:not(.campus-checkbox)){display:grid;gap:6px}.auth-content :deep(input:not([type=checkbox]):not([type=file]):not([role=combobox])),.auth-content :deep(select){width:100%;min-height:46px;padding:10px 13px;background:#f3f4f8;border:1px solid transparent;border-radius:8px;color:#241d30}.auth-content :deep(form button[type=submit]){background:#211b2b;color:#fff}.auth-content :deep(.registration .text h2){color:#211b2b}.auth-content :deep(.v4-stack){gap:14px}
@media(max-width:720px){.auth-shell{padding:14px}.auth-card{grid-template-columns:1fr;min-height:0}.auth-scene{min-height:240px;max-height:260px}.scene-art img{object-position:center 47%}.pupil{display:none}.scene-caption{bottom:18px;left:20px}.scene-caption h1{font-size:28px}.auth-content{padding:25px 16px}.auth-logo{justify-content:flex-start}}
@media(prefers-reduced-motion:reduce){.pupil{transition:none}}
</style>
