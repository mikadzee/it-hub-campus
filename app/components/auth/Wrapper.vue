<script setup lang="ts">
import Register from '~/components/auth/forms/Register.vue';
import Login from '~/components/auth/forms/Login.vue';

const destination = useAuthDestination();
const isLogin = ref(!!destination.value);
</script>

<template>
  <main class="auth-shell">
    <section class="auth-card">
      <aside class="auth-scene" aria-hidden="true">
        <img src="/images/auth/landscape.jpg" alt="" fetchpriority="high">
      </aside>

      <div class="auth-content">
        <NuxtLink class="auth-logo" to="/" aria-label="ITHub Socialnet — на главную">
          <img src="/images/logos/socialnet-dark.svg" alt="ITHub Socialnet">
        </NuxtLink>
        <Transition name="auth-mode" mode="out-in">
          <Login v-if="isLogin" key="login" />
          <Register v-else key="register" />
        </Transition>
        <p class="auth-switch">
          {{ isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?' }}
          <button type="button" @click="isLogin = !isLogin">
            {{ isLogin ? 'Зарегистрироваться' : 'Войти' }}
          </button>
        </p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.auth-shell {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: clamp(12px, 2.4vw, 36px);
  background: #100b16;
  color: #f5effa;
  color-scheme: dark;
}
.auth-card {
  width: min(1440px, 100%);
  min-height: min(760px, calc(100dvh - clamp(24px, 4.8vw, 72px)));
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  border-radius: 24px;
  padding: 8px;
  background: #1d1525;
  border: 1px solid #ffffff19;
  box-shadow: 0 16px 70px #03010566;
}
.auth-scene {
  position: relative;
  min-height: 560px;
  overflow: hidden;
  border-radius: 17px;
  background: #9ccbe8;
}
.auth-scene img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}
.auth-content {
  width: min(100%, 520px);
  min-width: 0;
  padding: 30px clamp(22px, 3vw, 44px);
  margin: auto;
  display: grid;
  gap: 18px;
}
.auth-logo { display: flex; align-items: center; justify-content: center; min-height: 44px; }
.auth-logo img { width: 190px; height: auto; }
.auth-mode-enter-active, .auth-mode-leave-active { transition: opacity .16s ease, transform .2s ease; }
.auth-mode-enter-from { opacity: 0; transform: translateX(8px); }
.auth-mode-leave-to { opacity: 0; transform: translateX(-8px); }
.auth-switch { text-align: center; font-size: 14px; color: #b9acc6; margin: 0; }
.auth-switch button { border: 0; background: none; color: #d3a6ff; font-weight: 700; cursor: pointer; }
.auth-content :deep(label:not(.campus-checkbox)) { display: grid; gap: 6px; }
.auth-content :deep(input:not([type=checkbox]):not([type=file]):not([role=combobox])), .auth-content :deep(select) {
  width: 100%; min-height: 44px; padding: 10px 13px; background: #2a2034; border: 1px solid #ffffff10; border-radius: 10px; color: #f5effa;
}
.auth-content :deep(form button[type=submit]), .auth-content :deep(.v4-form > .primary) {
  background: #9845cf; color: #fff; min-height: 46px; border-radius: 10px; transition: background .18s, transform .18s;
}
.auth-content :deep(form button[type=submit]:hover:not(:disabled)), .auth-content :deep(.v4-form > .primary:hover:not(:disabled)) { background: #ac63dd; }
.auth-content :deep(input:focus-visible), .auth-content :deep(select:focus-visible) { outline: 2px solid #bd79ef; outline-offset: 2px; }
.auth-content :deep(.error), .auth-content :deep(.v4-error) { color: #ff91ac; font-size: 13px; }
.auth-content :deep(.registration .text p), .auth-content :deep(.registration label), .auth-content :deep(.registration .password-hint) { color: #cec1da; }
.auth-content :deep(.registration .text h2) { color: #f5effa; font-size: clamp(26px,3vw,32px); }
.auth-content :deep(.registration) { gap: 16px; }
.auth-content :deep(.registration form) { gap: 13px; }
.auth-content :deep(.registration form .field) { gap: 5px; }
.auth-content :deep(.registration .text) { gap: 5px; }
.auth-content :deep(.v4-stack) { gap: 12px; }
.auth-content :deep(progress) { width: 100%; height: 6px; appearance: none; border: 0; border-radius: 12px; background: #392b45; overflow: hidden; }
.auth-content :deep(progress::-webkit-progress-bar) { background: #392b45; }
.auth-content :deep(progress::-webkit-progress-value) { background: #9800d3; border-radius: 12px; transition: width .3s ease; }
.auth-content :deep(progress::-moz-progress-bar) { background: #9800d3; border-radius: 12px; }
@media (min-width: 761px) and (max-height: 820px) {
  .auth-shell { padding: 14px 20px; }
  .auth-card { min-height: calc(100dvh - 28px); }
  .auth-content { padding-block: 15px; gap: 12px; }
  .auth-logo img { width: 168px; }
  .auth-content :deep(.registration) { gap: 12px; }
  .auth-content :deep(.registration form) { gap: 10px; }
  .auth-content :deep(.registration form .field) { gap: 4px; }
  .auth-content :deep(.registration form label) { font-size: 14px; }
  .auth-content :deep(.registration .text p) { font-size: 14px; }
  .auth-content :deep(.registration .password-hint) { font-size: 13px; margin-top: -3px; }
  .auth-content :deep(.v4-stack) { gap: 9px; }
}
@media (max-width: 760px) {
  .auth-shell { padding: 10px; }
  .auth-card { grid-template-columns: 1fr; min-height: 0; }
  .auth-scene { min-height: 170px; height: clamp(170px, 31vw, 260px); }
  .auth-scene img { object-position: center 57%; }
  .auth-content { padding: 22px 15px; }
  .auth-logo { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .auth-mode-enter-active, .auth-mode-leave-active, .auth-content :deep(progress::-webkit-progress-value) { transition: none; }
}
</style>
