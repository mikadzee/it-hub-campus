<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const host = ref<HTMLElement | null>(null);
let frame = 0;
let targetX = 0;
let targetY = 0;
let currentX = 0;
let currentY = 0;
let reducedMotion: MediaQueryList | undefined;
let lastTime = 0;

function clamp(value: number) { return Math.max(-1, Math.min(1, value)); }
function pointerMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || reducedMotion?.matches || !host.value) return;
  const bounds = host.value.getBoundingClientRect();
  targetX = clamp((event.clientX - bounds.left - bounds.width / 2) / (window.innerWidth * 0.42));
  targetY = clamp((event.clientY - bounds.top - bounds.height / 2) / (window.innerHeight * 0.45));
}
function reset() { targetX = 0; targetY = 0; }
function animate(now: number) {
  const delta = Math.min((now - (lastTime || now)) / 1000, 0.05);
  lastTime = now;
  const response = 1 - Math.exp(-5 * delta);
  currentX += (targetX - currentX) * response;
  currentY += (targetY - currentY) * response;
  const element = host.value;
  if (element) {
    const idle = Math.sin(now * 0.0016);
    element.style.setProperty('--gaze-x', `${(currentX * 8).toFixed(2)}px`);
    element.style.setProperty('--gaze-y', `${(currentY * 6).toFixed(2)}px`);
    element.style.setProperty('--small-gaze-x', `${(currentX * 5).toFixed(2)}px`);
    element.style.setProperty('--small-gaze-y', `${(currentY * 4).toFixed(2)}px`);
    element.style.setProperty('--body-x', `${(currentX * 16).toFixed(2)}px`);
    element.style.setProperty('--body-y', `${(currentY * 6 + idle * 4).toFixed(2)}px`);
    element.style.setProperty('--lean', `${(currentX * 5).toFixed(2)}deg`);
    element.style.setProperty('--small-lean', `${(currentX * -4).toFixed(2)}deg`);
    element.style.setProperty('--hand-angle', `${(-8 - currentX * 10 + Math.sin(now * 0.003) * 5).toFixed(2)}deg`);
  }
  frame = requestAnimationFrame(animate);
}
onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches) return;
  window.addEventListener('pointermove', pointerMove, { passive: true });
  document.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  frame = requestAnimationFrame(animate);
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener('pointermove', pointerMove);
  document.removeEventListener('pointerleave', reset);
  window.removeEventListener('blur', reset);
});
</script>

<template>
  <div ref="host" class="auth-companions" aria-hidden="true">
    <svg viewBox="0 0 700 760" role="presentation">
      <defs>
        <linearGradient id="friend-violet" x1=".16" y1=".06" x2=".84" y2=".95">
          <stop offset="0" stop-color="#e0bbff"/><stop offset=".38" stop-color="#b37df5"/><stop offset="1" stop-color="#6c49c2"/>
        </linearGradient>
        <linearGradient id="friend-coral" x1=".05" y1="0" x2=".9" y2="1">
          <stop offset="0" stop-color="#ffe0bd"/><stop offset=".52" stop-color="#ffc0b7"/><stop offset="1" stop-color="#e889ac"/>
        </linearGradient>
        <linearGradient id="friend-eye" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dbf6ff"/>
        </linearGradient>
        <radialGradient id="friend-aura"><stop offset="0" stop-color="#cba6ff" stop-opacity=".35"/><stop offset="1" stop-color="#cba6ff" stop-opacity="0"/></radialGradient>
        <filter id="friend-shadow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="17"/></filter>
      </defs>

      <ellipse cx="335" cy="475" rx="300" ry="260" fill="url(#friend-aura)" />
      <path d="M98 398c55-64 122-92 201-85" fill="none" stroke="#e9cfff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 13" />
      <path d="M492 341c53 26 89 73 103 131" fill="none" stroke="#f9d1f6" stroke-opacity=".34" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 13" />
      <circle class="friend-spark spark-one" cx="135" cy="377" r="5" fill="#d5fdff"/>
      <circle class="friend-spark spark-two" cx="562" cy="295" r="4" fill="#fcd7fa"/>
      <circle class="friend-spark spark-three" cx="573" cy="454" r="3" fill="#d5fdff"/>
      <ellipse cx="318" cy="716" rx="180" ry="22" fill="#0e0e35" opacity=".55" filter="url(#friend-shadow)" />
      <ellipse cx="523" cy="709" rx="107" ry="15" fill="#0e0e35" opacity=".42" filter="url(#friend-shadow)" />

      <g class="friend-main">
        <path d="M256 631c-6 28-8 49-7 74" fill="none" stroke="#8766d5" stroke-width="27" stroke-linecap="round" />
        <path d="M383 632c9 27 11 47 11 70" fill="none" stroke="#7659ca" stroke-width="27" stroke-linecap="round" />
        <ellipse cx="245" cy="703" rx="37" ry="17" fill="#d7b6ff" />
        <ellipse cx="405" cy="704" rx="37" ry="17" fill="#d7b6ff" />
        <path d="M205 424c-32 19-64 50-83 82" fill="none" stroke="#9b70e5" stroke-width="35" stroke-linecap="round" />
        <circle cx="118" cy="511" r="24" fill="#d8b7ff" />
        <path d="M174 435c-7-78 24-164 96-199 61-30 139-22 187 35 50 61 34 162 25 245-7 78-48 141-158 146-102 5-153-49-159-130-3-37-4-68 9-97Z" fill="url(#friend-violet)" stroke="#e7c7ff" stroke-opacity=".48" stroke-width="3" />
        <path d="M231 291c40-47 104-64 157-37" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="18" stroke-linecap="round" />
        <path d="M179 520c25 87 81 113 157 116" fill="none" stroke="#6745ae" stroke-opacity=".28" stroke-width="34" stroke-linecap="round" />
        <g class="friend-hand">
          <path d="M448 436c30-13 57-41 77-75" fill="none" stroke="#a77deb" stroke-width="36" stroke-linecap="round" />
          <ellipse cx="533" cy="348" rx="26" ry="29" fill="#e2c6ff" />
          <path d="M511 340c-5-14-6-28-3-36m16 30c-2-15 0-30 6-37m10 36c3-13 8-24 14-30" fill="none" stroke="#e2c6ff" stroke-width="12" stroke-linecap="round" />
        </g>
        <g class="friend-eyes">
          <ellipse cx="274" cy="397" rx="31" ry="38" fill="url(#friend-eye)" />
          <ellipse cx="368" cy="397" rx="31" ry="38" fill="url(#friend-eye)" />
          <g class="friend-pupils"><ellipse cx="275" cy="399" rx="12" ry="19" fill="#24163f"/><ellipse cx="369" cy="399" rx="12" ry="19" fill="#24163f"/><circle cx="270" cy="392" r="5" fill="#fff"/><circle cx="364" cy="392" r="5" fill="#fff"/></g>
        </g>
        <ellipse cx="228" cy="455" rx="20" ry="9" fill="#f3a5db" opacity=".72" />
        <ellipse cx="415" cy="455" rx="20" ry="9" fill="#f3a5db" opacity=".72" />
        <path d="M295 477c17 18 42 18 58 0" fill="none" stroke="#6442a0" stroke-width="6" stroke-linecap="round" />
        <path d="M272 562c36 17 70 17 105-1" fill="none" stroke="#f4dbff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round" />
      </g>

      <g class="friend-small">
        <path d="M482 647c-3 22-4 40-3 53m71-51c4 22 5 38 5 51" fill="none" stroke="#eb93a9" stroke-width="18" stroke-linecap="round" />
        <ellipse cx="476" cy="704" rx="28" ry="13" fill="#ffe4c5"/><ellipse cx="557" cy="704" rx="28" ry="13" fill="#ffe4c5"/>
        <path d="M465 547c-22-8-43-24-56-43m147 37c22-13 38-35 47-53" fill="none" stroke="#f3a3aa" stroke-width="26" stroke-linecap="round" />
        <circle cx="404" cy="499" r="17" fill="#ffdfc5"/><circle cx="607" cy="482" r="17" fill="#ffdfc5"/>
        <path d="M435 545c-4-58 18-100 71-114 54-14 102 17 111 75 13 83-15 160-97 169-79 9-106-44-85-130Z" fill="url(#friend-coral)" stroke="#ffe2d0" stroke-width="3" />
        <path d="M461 466c26-20 58-26 83-18" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="12" stroke-linecap="round" />
        <g class="small-eyes"><ellipse cx="484" cy="538" rx="19" ry="24" fill="#fff"/><ellipse cx="550" cy="538" rx="19" ry="24" fill="#fff"/><g class="small-pupils"><ellipse cx="486" cy="540" rx="8" ry="12" fill="#402248"/><ellipse cx="552" cy="540" rx="8" ry="12" fill="#402248"/><circle cx="483" cy="534" r="3" fill="#fff"/><circle cx="549" cy="534" r="3" fill="#fff"/></g></g>
        <ellipse cx="453" cy="581" rx="12" ry="6" fill="#d66d9f" opacity=".6"/><ellipse cx="581" cy="581" rx="12" ry="6" fill="#d66d9f" opacity=".6"/>
        <path d="M502 589c9 10 20 10 29 0" fill="none" stroke="#8f496e" stroke-width="4" stroke-linecap="round" />
        <path d="M502 435c8-25 23-38 39-41" fill="none" stroke="#ffcaba" stroke-width="17" stroke-linecap="round" />
        <circle cx="546" cy="390" r="17" fill="#ffdebd" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.auth-companions { --gaze-x:0px; --gaze-y:0px; --small-gaze-x:0px; --small-gaze-y:0px; --body-x:0px; --body-y:0px; --lean:0deg; --small-lean:0deg; --hand-angle:-8deg; position:absolute; inset:0; z-index:1; pointer-events:none; }
.auth-companions svg { position:absolute; width:100%; max-width:none; height:83%; left:0; bottom:0; overflow:visible; }
.friend-main { transform-box:view-box; transform-origin:320px 700px; transform:translate(var(--body-x),var(--body-y)) rotate(var(--lean)); }
.friend-small { transform-box:view-box; transform-origin:520px 685px; transform:translate(calc(var(--body-x) * -.45),calc(var(--body-y) * .6)) rotate(var(--small-lean)); }
.friend-pupils { transform:translate(var(--gaze-x),var(--gaze-y)); }
.small-pupils { transform:translate(var(--small-gaze-x),var(--small-gaze-y)); }
.friend-hand { transform-box:view-box; transform-origin:448px 436px; transform:rotate(var(--hand-angle)); }
.friend-eyes { transform-box:fill-box; transform-origin:center; animation:friend-blink 6.1s infinite; }
.small-eyes { transform-box:fill-box; transform-origin:center; animation:friend-blink 7.3s 1.6s infinite; }
.friend-spark { animation:friend-glimmer 3.5s ease-in-out infinite alternate; }
.spark-two { animation-delay:-1.3s; }.spark-three { animation-delay:-2.4s; }
@keyframes friend-blink { 0%,43%,46%,100% { transform:scaleY(1); } 44.5% { transform:scaleY(.08); } }
@keyframes friend-glimmer { from { opacity:.25; transform:scale(.75); } to { opacity:.9; transform:scale(1.3); } }
@media (max-width:760px) { .auth-companions svg { width:300px; height:340px; left:auto; right:-40px; bottom:-100px; } }
@media (prefers-reduced-motion:reduce) { .friend-eyes,.small-eyes,.friend-spark { animation:none; } }
</style>
