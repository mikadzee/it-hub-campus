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
  min-width:0; display:grid; grid-template-rows:auto 1fr; overflow:hidden;
  border:1px solid #ffffff19; border-radius:20px; background:#1b1522;
  transition:border-color .25s, box-shadow .25s;
}
.community-card:is(:hover,:focus-within) {border-color:#b47ae66b;box-shadow:0 10px 28px #08040e38;}
.community-cover {position:relative;display:block;overflow:hidden;height:clamp(170px,17vw,265px);background:#292032;}
.community-cover img {display:block;width:100%;height:100%;object-fit:cover;object-position:center 45%;transition:transform .55s cubic-bezier(.2,.8,.2,1);}
.community-card--study img {object-position:center 38%;}
.community-card:is(:hover,:focus-within) img {transform:scale(1.035);}
.community-copy {display:grid;align-content:start;gap:8px;padding:20px 24px 23px;background:#1b1522;}
.community-meta {display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;color:#c7a8e1;font-size:13px;font-weight:600;}
.community-meta > span {display:inline-flex;gap:6px;align-items:center;}
.community-meta svg {width:16px;height:16px;}
.community-member {border-radius:20px;padding:3px 8px;background:#382646;}
.community-copy h2 {font-size:clamp(23px,2.2vw,34px);letter-spacing:-.035em;line-height:1.15;margin:0;color:#f6effb;}
.community-copy p {color:#bfb3ca;line-height:1.5;margin:0;}
.community-action {justify-self:start;display:inline-flex;align-items:center;gap:12px;margin-top:8px;padding:10px 15px;min-height:42px;border-radius:12px;border:1px solid #b98ce64d;color:#e3c4ff;background:#352342;font-weight:700;font-size:14px;cursor:pointer;transition:background .2s;}
.community-action:hover {background:#49305d;}
.community-action:disabled {opacity:.6;cursor:wait;}
.community-action span {font-size:17px;line-height:1;}
.community-cover:focus-visible {outline-offset:-5px;}
@media(max-width:660px){.community-copy{padding:16px 18px 19px;}.community-cover{height:clamp(155px,48vw,250px);}}
@media(prefers-reduced-motion:reduce){.community-card,.community-cover img,.community-action{transition:none;}}
</style>
