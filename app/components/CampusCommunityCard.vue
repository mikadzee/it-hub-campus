<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router';
import type { CampusCommunity } from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';

const props = defineProps<{ community: CampusCommunity; to: RouteLocationRaw; chatTo: RouteLocationRaw; busy: boolean }>();
defineEmits<{ join: [] }>();

const covers: Record<string, string> = {
  campus: '3184339',
  development: '1181675',
  design: '196644',
  study: '256455',
};
const cover = computed(() => '/images/campus-v4/' + (covers[props.community.slug] ?? '3184292') + '.jpg');
const members = computed(() => {
  const count = props.community.members;
  const ending = new Intl.PluralRules('ru').select(count);
  const words: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'участник', few: 'участника' };
  return count + ' ' + (words[ending] ?? 'участников');
});
</script>

<template>
  <article class="community-card" :class="'community-card--' + community.slug">
    <NuxtLink :to="to" class="community-cover" :aria-label="community.title">
      <img :src="cover" alt="" width="1100" height="730" decoding="async">
      <div class="community-scene" aria-hidden="true">
        <template v-if="community.slug === 'campus'">
          <div class="bubble bubble-text"><span></span><span></span></div>
          <div class="bubble bubble-dots"><i></i><i></i><i></i></div>
        </template>
        <div v-else-if="community.slug === 'development'" class="code-window">
          <span class="code-bar"><i></i><i></i><i></i></span>
          <span class="code-line"><b>const</b> campus = {</span>
          <span class="code-line">&nbsp; idea: 'build',</span>
          <span class="code-line">};<i class="code-caret"></i></span>
        </div>
        <div v-else-if="community.slug === 'design'" class="drawing-board">
          <div class="draw-stroke"></div><span class="draw-nib"></span>
          <div class="draw-palette"><i></i><i></i><i></i></div>
        </div>
        <div v-else-if="community.slug === 'study'" class="study-books">
          <span></span><span></span><span></span>
        </div>
        <SvgIcon v-else :icon="community.icon" />
      </div>
    </NuxtLink>
    <div class="community-copy">
      <div class="community-meta"><span><SvgIcon icon="icon-users" />{{ members }}</span><span v-if="community.joined" class="community-member">Вы участник</span></div>
      <h2><NuxtLink :to="to">{{ community.title }}</NuxtLink></h2>
      <p>{{ community.summary }}</p>
      <NuxtLink v-if="community.joined" :to="chatTo" class="community-action">Открыть чат <span aria-hidden="true">→</span></NuxtLink>
      <button v-else type="button" class="community-action" :disabled="busy" @click="$emit('join')">Вступить <span aria-hidden="true">+</span></button>
    </div>
  </article>
</template>

<style scoped>
.community-card {
  --card-accent: #573876;
  --card-tint: #f2eaf9;
  min-width: 0;
  display: grid;
  grid-template-rows: auto 1fr;
  overflow: hidden;
  border: 1px solid #442f56;
  border-radius: 22px;
  background: #1c1520;
  transition: box-shadow .3s ease, border-color .3s ease, transform .3s ease;
}
.community-card--campus { --card-accent: #653888; --card-tint: #f1e4ff; }
.community-card--development { --card-accent: #175c49; --card-tint: #e6f4eb; }
.community-card--design { --card-accent: #943d31; --card-tint: #fdece2; }
.community-card--study { --card-accent: #3e528d; --card-tint: #e8edfb; }
.community-card:is(:hover, :focus-within) {
  border-color: color-mix(in srgb, var(--card-accent) 29%, #3d3046);
  box-shadow: 0 16px 36px #34214c18;
}
.community-cover { position: relative; display: block; overflow: hidden; height: clamp(180px, 19vw, 270px); background: var(--card-tint); }
.community-cover:focus-visible { outline-offset: -5px; }
.community-cover img { width: 100%; height: 100%; object-fit: cover; object-position: center 47%; display: block; transition: transform .6s cubic-bezier(.2,.8,.2,1); }
.community-card--campus img { object-position: center 43%; }
.community-card--study img { object-position: center 38%; }
.community-cover::after { content: ''; position: absolute; inset: 0; background: linear-gradient(138deg, transparent 44%, color-mix(in srgb, var(--card-accent) 71%, transparent)); pointer-events: none; }
.community-card:is(:hover, :focus-within) img { transform: scale(1.045); }

.community-copy { display: grid; align-content: start; gap: 8px; padding: 18px 22px 22px; background: linear-gradient(145deg, var(--card-tint), #1c1520 60%); }
.community-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; color: var(--card-accent); font-size: 13px; font-weight: 650; }
.community-meta > span { display: inline-flex; gap: 6px; align-items: center; }
.community-meta svg { width: 16px; height: 16px; }
.community-meta .community-member { border-radius: 20px; padding: 3px 8px; background: #1c1520; }
.community-copy h2 { font-size: clamp(23px, 2.45vw, 35px); letter-spacing: -.05em; line-height: 1.09; margin-top: 3px; }
.community-copy p { color: #c6bad7; line-height: 1.45; }
.community-action { justify-self: start; display: inline-flex; align-items: center; gap: 16px; margin-top: 7px; padding: 9px 13px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--card-accent) 23%, #3d3046); color: var(--card-accent); background: #1c1520; font-weight: 720; font-size: 14px; cursor: pointer; transition: background .2s, color .2s; }
.community-action:hover { color: #fff; background: var(--card-accent); }
.community-action:disabled { opacity: .6; cursor: wait; }
.community-action span { font-size: 17px; line-height: 1; }

.community-scene { position: absolute; z-index: 1; right: 6%; bottom: 13%; width: 146px; height: 99px; display: grid; align-items: center; justify-items: end; pointer-events: none; }
.community-scene > svg { width: 50px; height: 50px; color: #fff; }
.bubble { position: absolute; display: flex; align-items: center; border-radius: 16px; padding: 11px 14px; box-shadow: 0 8px 18px #3b1b5b40; }
.bubble::after { content: ''; position: absolute; bottom: -5px; width: 13px; height: 12px; background: inherit; transform: skewY(-32deg); border-radius: 0 0 3px 3px; }
.bubble-text { right: 34px; top: 5px; width: 98px; height: 47px; display: grid; gap: 6px; align-content: center; background: #231129; transform: rotate(-8deg); }
.bubble-text::after { left: 12px; }
.bubble-text span { width: 65px; height: 5px; border-radius: 5px; background: #9c64bc; transform-origin: left; }
.bubble-text span + span { width: 48px; }
.bubble-dots { right: 2px; bottom: 4px; gap: 5px; background: #6a35a1; transform: rotate(9deg); }
.bubble-dots::after { right: 11px; }
.bubble i, .code-bar i { width: 6px; height: 6px; border-radius: 50%; background: #27132e; }

.code-window { width: 151px; padding: 10px 12px; border: 1px solid #30644a99; border-radius: 13px; background: #132d29; color: #d3ffe2; font: 11px/1.45 ui-monospace, monospace; box-shadow: 0 8px 18px #132d2966; transform: rotate(-6deg); }
.code-bar { display: flex; gap: 4px; margin-bottom: 8px; }
.code-bar i { width: 5px; height: 5px; background: #214133; }
.code-line { display: block; white-space: nowrap; overflow: hidden; width: 100%; }
.code-line b { color: #afccff; }
.code-caret { display: inline-block; height: 9px; width: 2px; margin-left: 3px; background: #203e1a; }

.drawing-board { position: relative; width: 116px; height: 87px; overflow: hidden; background: #2e2313; border: 1px solid #3d3046cf; border-radius: 12px; transform: rotate(9deg); box-shadow: 0 8px 20px #4c271947; }
.draw-stroke { position: absolute; inset: 17px 19px 26px; border: 4px solid #a34a6c; border-radius: 64% 36% 61% 39%; transform: rotate(-24deg); }
.draw-nib { position: absolute; right: 11px; top: 16px; width: 32px; height: 8px; border-radius: 3px; background: #632c4e; transform: rotate(-38deg); }
.draw-palette { display: flex; gap: 4px; position: absolute; right: 9px; bottom: 8px; }
.draw-palette i { width: 10px; height: 10px; border-radius: 50%; background: #a34a6c; }
.draw-palette i:nth-child(2) { background: #f18e69; }
.draw-palette i:nth-child(3) { background: #4a7565; }

.study-books { position: relative; width: 125px; height: 91px; }
.study-books span { position: absolute; bottom: 6px; right: 2px; width: 105px; height: 24px; border: 5px solid #364b79; border-left-width: 10px; background: repeating-linear-gradient(#2d2612 0 3px, #383120 3px 4px); border-radius: 8px 3px 3px 8px; transform: rotate(-5deg); box-shadow: 0 5px 12px #17294737; }
.study-books span:nth-child(2) { bottom: 31px; right: 13px; border-color: #667ca2; transform: rotate(8deg); }
.study-books span:nth-child(3) { bottom: 54px; right: 7px; border-color: #9474ab; transform: rotate(-12deg); }

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .community-card:is(:hover, :focus-within) { transform: translateY(-4px); }
  .community-card:is(:hover, :focus-within) .bubble-text span { animation: message-in .35s ease both; }
  .community-card:is(:hover, :focus-within) .bubble-text span + span { animation-delay: .13s; }
  .community-card:is(:hover, :focus-within) .bubble-dots i { animation: typing .85s ease-in-out 2; }
  .community-card:is(:hover, :focus-within) .bubble-dots i:nth-child(2) { animation-delay: .12s; }
  .community-card:is(:hover, :focus-within) .bubble-dots i:nth-child(3) { animation-delay: .24s; }
  .community-card:is(:hover, :focus-within) .code-line { animation: code-in .42s steps(15,end) both; }
  .community-card:is(:hover, :focus-within) .code-line:nth-child(3) { animation-delay: .29s; }
  .community-card:is(:hover, :focus-within) .code-line:nth-child(4) { animation-delay: .54s; }
  .community-card:is(:hover, :focus-within) .code-caret { animation: blink .7s steps(2) 3; }
  .community-card:is(:hover, :focus-within) .draw-stroke { animation: reveal-drawing .72s ease-out both; }
  .community-card:is(:hover, :focus-within) .draw-nib { animation: pencil .72s ease-out both; }
  .community-card:is(:hover, :focus-within) .study-books span { animation: book-stack .48s cubic-bezier(.18,.75,.3,1.3) both; }
  .community-card:is(:hover, :focus-within) .study-books span:nth-child(2) { animation-delay: .14s; }
  .community-card:is(:hover, :focus-within) .study-books span:nth-child(3) { animation-delay: .26s; }
}
@keyframes message-in { from { transform: scaleX(0); } }
@keyframes typing { 50% { transform: translateY(-4px); opacity: .55; } }
@keyframes code-in { from { width: 0; } }
@keyframes blink { 50% { opacity: 0; } }
@keyframes reveal-drawing { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes pencil { 0% { translate: -56px 27px; } 45% { translate: -26px 0; } 75% { translate: -12px 19px; } }
@keyframes book-stack { from { translate: 25px -20px; opacity: .3; } }
@media (prefers-reduced-motion: reduce) {
  .community-card, .community-cover img, .community-action { transition: none; }
  .community-card:is(:hover, :focus-within) img { transform: none; }
}
@media (max-width: 550px) {
  .community-cover { height: 185px; }
  .community-copy { padding: 16px 17px 18px; }
  .community-scene { scale: .85; transform-origin: bottom right; }
}
</style>
