<script setup lang="ts">
import Register from '~/components/auth/forms/Register.vue';
import Login from '~/components/auth/forms/Login.vue';

const destination = useAuthDestination();
const isLogin = ref(!!destination.value);
const shell = ref<HTMLElement>();
let frame = 0;
let x = 0, y = 0, tx = 0, ty = 0;
let motion: MediaQueryList | undefined;
function tick() {
  frame = 0;
  x += (tx - x) * .12;
  y += (ty - y) * .12;
  shell.value?.style.setProperty('--auth-x', x.toFixed(2) + 'px');
  shell.value?.style.setProperty('--auth-y', y.toFixed(2) + 'px');
  if (Math.abs(tx-x) + Math.abs(ty-y) > .08) frame = requestAnimationFrame(tick);
}
function move(event: PointerEvent) {
  if (!motion?.matches || event.pointerType !== 'mouse') return;
  tx = (event.clientX / innerWidth - .5) * 32;
  ty = (event.clientY / innerHeight - .5) * 24;
  if (!frame) frame = requestAnimationFrame(tick);
}
function reset() { tx = ty = 0; if (!frame) frame = requestAnimationFrame(tick); }
onMounted(() => {
  motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  window.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener('pointermove', move);
  document.documentElement.removeEventListener('pointerleave', reset);
  window.removeEventListener('blur', reset);
});
</script>

<template>
  <main ref="shell" class="auth-shell">
    <div class="auth-backdrop" aria-hidden="true">
      <i v-for="n in 24" :key="n" :style="{ left: (n * 37 % 100) + '%', top: (n * 23 % 100) + '%', '--i': n }"></i>
    </div>
    <section class="auth-card">
      <aside class="auth-scene" aria-hidden="true">
        <img src="/images/auth/landscape.jpg" alt="" fetchpriority="high">
        <div class="scene-light"></div>
        <div class="scene-motes"><i v-for="n in 12" :key="n" :style="{ '--i': n, left: (n * 23 % 94) + '%', top: (n * 17 % 88) + '%' }"></i></div>
      </aside>

      <div class="auth-content">
        <NuxtLink class="auth-logo" to="/" aria-label="IThub Socialnet — на главную">
          <img src="/images/logos/socialnet-dark.svg" alt="IThub Socialnet">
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

/* Cursor-responsive landscape and soft entrance motion. */
.auth-shell { --auth-x:0px; --auth-y:0px; }
.auth-scene img { transform:translate(calc(var(--auth-x) * -.5),calc(var(--auth-y) * -.5)) scale(1.055); }
.scene-light {position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at calc(50% + var(--auth-x)) calc(30% + var(--auth-y)),#fff6,transparent 58%);mix-blend-mode:soft-light;animation:scene-breathe 7s ease-in-out infinite alternate;}
.scene-motes {position:absolute;inset:0;pointer-events:none;translate:var(--auth-x) var(--auth-y);}
.scene-motes i {position:absolute;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 9px #fff9;opacity:0;animation:mote-drift calc(4s + var(--i) * .3s) calc(var(--i) * -.6s) ease-in-out infinite;}
@keyframes mote-drift {0%,100%{opacity:0;transform:translate(0,12px) scale(.5)}50%{opacity:.7;transform:translate(10px,-18px) scale(1.3)}}
@keyframes scene-breathe {to{opacity:.45}}
.auth-card {animation:card-arrive .65s cubic-bezier(.2,.8,.2,1) both;}
.auth-logo img {transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .3s;}
.auth-logo:hover img {transform:scale(1.055) rotate(-2deg);filter:drop-shadow(0 0 12px #a000d966);}
.auth-content :deep(input),.auth-content :deep(select) {transition:background .22s,border-color .22s,box-shadow .22s;}
.auth-content :deep(input:focus),.auth-content :deep(select:focus) {border-color:#b56bea;box-shadow:0 0 0 3px #ab00ea22;}
.auth-content :deep(form button[type=submit]),.auth-content :deep(.v4-form > .primary) {transition:transform .2s,box-shadow .25s,background .2s;}
.auth-content :deep(form button[type=submit]:hover),.auth-content :deep(.v4-form > .primary:hover) {transform:translateY(-2px);box-shadow:0 8px 20px #9b32d348;}
.auth-switch button {transition:color .2s,text-shadow .2s;}
.auth-switch button:hover {color:#f1ddff;text-shadow:0 0 12px #ba73ee88;}
@keyframes card-arrive {from{opacity:0;transform:translateY(12px) scale(.99)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
  .auth-card,.scene-light,.scene-motes i{animation:none!important;}
  .auth-scene img,.scene-motes{transform:none;translate:none;}
  .auth-content :deep(input),.auth-content :deep(select),.auth-logo img{transition:none;}
}

.auth-shell {position:relative;isolation:isolate;overflow:clip;}
.auth-backdrop {position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;
  background:radial-gradient(ellipse 42% 430px at calc(50% + var(--auth-x)) 12%,#7627a54a,transparent 85%),radial-gradient(ellipse 45% 500px at 85% 85%,#49267a45,transparent 90%),#100b16;}
.auth-backdrop::before {content:'';position:absolute;inset:-25%;background:radial-gradient(ellipse at 30% 45%,#9137d526,transparent 42%),radial-gradient(ellipse at 70% 60%,#573bc42b,transparent 38%);translate:var(--auth-x) var(--auth-y);animation:backdrop-drift 18s ease-in-out infinite alternate;}
.auth-backdrop i {position:absolute;width:3px;height:3px;border-radius:50%;background:#c9a0ff;box-shadow:0 0 10px #a454ff;translate:var(--auth-x) var(--auth-y);animation:backdrop-star calc(4s + var(--i) * .22s) calc(var(--i) * -.5s) ease-in-out infinite alternate;}
@keyframes backdrop-drift {to{transform:translate(6%,4%) rotate(9deg) scale(1.08)}}
@keyframes backdrop-star {from{opacity:.15;transform:translateY(8px) scale(.7)}to{opacity:.8;transform:translateY(-12px) scale(1.3)}}
@media(prefers-reduced-motion:reduce){.auth-backdrop *,.auth-backdrop::before{animation:none!important;translate:none!important;}}
</style>
