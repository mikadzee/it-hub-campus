<script setup lang="ts">
import { pages } from '~/constants/navigation';
import SvgIcon from '~/components/shared/SvgIcon.vue';
import type { CampusNotification } from '#shared/opportunities';
const props = defineProps<{ links: {path:string;name:string;icon:string}[]; chatUnread:number; authenticated:boolean; alerts:CampusNotification[]; unread:number }>();
const emit = defineEmits<{ 'open-campus': [] }>();
const route = useRoute();
const primary = computed(() => [...pages.map(p => ({...p, label: p.path === '/events' ? 'Афиша' : p.path === '/ideas' ? 'Идеи' : p.name})), props.authenticated
  ? {path:'/profile',name:'Профиль',label:'Профиль',icon:'icon-profile'}
  : {path:'/auth',name:'Войти',label:'Войти',icon:'icon-profile'}]);
const extra = computed(() => props.links.filter(link => !primary.value.some(item => item.path === link.path)));
const parent = computed(() => '/' + (route.path.split('/')[1] || ''));
const current = computed(() => {
  const match=primary.value.findIndex(l=>l.path===parent.value || l.path===route.path);
  return match >= 0 ? match : extra.value.some(l=>l.path===parent.value) ? 5 : -1;
});
const more=ref(false);
const menu = ref<HTMLElement>();
const toggle = ref<HTMLButtonElement>();
const indexCenter = (index:number) => (Math.max(0,index)+.5)*100;
const position=ref(indexCenter(current.value));
const depth=ref(current.value<0?0:1);
let frame=0, velocity=0, depthVelocity=0;
let last=0;
let reduced:MediaQueryList|undefined;
let mounted=false;
const contour=computed(()=>{
  const x = Math.max(50,Math.min(550,position.value)), d=Math.max(0,depth.value)*29, w=34;
  return `M 15 26 H ${x-w} C ${x-23} 26 ${x-24} ${26+d} ${x} ${26+d} C ${x+24} ${26+d} ${x+23} 26 ${x+w} 26 H 585 Q 600 26 600 41 V 90 H 0 V 41 Q 0 26 15 26 Z`;
});
function tick(now:number) {
  const dt=Math.min(.025, Math.max(.001,(now-last)/1000));last=now;
  const target=indexCenter(current.value), goal=current.value<0?0:1;
  velocity+=(target-position.value)*225*dt;velocity*=Math.exp(-20*dt);position.value+=velocity*dt;
  depthVelocity+=(goal-depth.value)*240*dt;depthVelocity*=Math.exp(-22*dt);depth.value+=depthVelocity*dt;
  if(Math.abs(target-position.value)>.15 || Math.abs(velocity)>.15 || Math.abs(goal-depth.value)>.002 || Math.abs(depthVelocity)>.003)frame=requestAnimationFrame(tick);
  else {position.value=target;depth.value=goal;frame=0;}
}
function update() {
  if(!mounted)return;
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(reduced?.matches){position.value=indexCenter(current.value);depth.value=current.value<0?0:1;velocity=0;depthVelocity=0;return;}
  last=performance.now();frame=requestAnimationFrame(tick);
}
watch(current,update);
watch(()=>route.fullPath,()=>{more.value=false;});
function closeMore(event:PointerEvent){if(more.value && event.target instanceof Node && !menu.value?.contains(event.target) && !toggle.value?.contains(event.target))more.value=false;}
function escape(){more.value=false;toggle.value?.focus();}
onMounted(()=>{mounted=true;reduced=window.matchMedia('(prefers-reduced-motion: reduce)');reduced.addEventListener('change',update);document.addEventListener('pointerdown',closeMore);});
onBeforeUnmount(()=>{mounted=false;cancelAnimationFrame(frame);reduced?.removeEventListener('change',update);document.removeEventListener('pointerdown',closeMore);});
</script>

<template>
  <nav class="v4-mobile-nav imm-liquid-nav" aria-label="Основное меню" @keydown.esc="escape">
    <svg class="imm-liquid-shape" viewBox="0 0 600 90" preserveAspectRatio="none" aria-hidden="true"><path :d="contour" fill="#211929" stroke="#584268" stroke-width="1.15" vector-effect="non-scaling-stroke"/></svg>
    <NuxtLink v-for="(item,i) in primary" :key="item.path" :to="item.path" class="imm-liquid-tab" :aria-label="item.name" :aria-current="current===i?(route.path===item.path?'page':'location'):undefined"><span class="imm-liquid-icon"><SvgIcon :icon="item.icon"/></span><span class="imm-liquid-label">{{item.label}}</span></NuxtLink>
    <button ref="toggle" type="button" class="imm-liquid-tab" :class="{'is-section':current===5}" aria-label="Ещё разделы" :aria-current="current===5?'location':undefined" :aria-expanded="more" aria-controls="imm-mobile-more" @click="more=!more"><span class="imm-liquid-icon"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg><b v-if="chatUnread" class="imm-mobile-unread">{{chatUnread>99?'99+':chatUnread}}</b></span><span class="imm-liquid-label">Ещё</span></button>
    <div v-if="more" id="imm-mobile-more" ref="menu" class="imm-liquid-menu">
      <button type="button" class="imm-mobile-campus" @click="more=false;emit('open-campus')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/></svg><span>Сменить кампус</span></button>
      <CampusNotificationPanel v-if="authenticated" class="imm-mobile-notifications" :alerts="alerts" :unread="unread" :chat-unread="chatUnread" />
      <NuxtLink v-for="link in extra" :key="link.path" :to="link.path" :aria-current="parent===link.path?'page':undefined" @click="more=false"><CampusGlyph v-if="link.path==='/admin'" name="shield"/><SvgIcon v-else :icon="link.icon"/><span>{{link.name}}</span><b v-if="link.path==='/chats'&&chatUnread">{{chatUnread}}</b></NuxtLink>
    </div>
  </nav>
</template>
<style scoped>
.imm-liquid-nav { display:none; }
@media(max-width:840px) {
  .v4-mobile-nav.imm-liquid-nav { display:grid;grid-template-columns:repeat(6,minmax(0,1fr));position:fixed;inset:auto 0 0;z-index:20;height:calc(82px + env(safe-area-inset-bottom));padding:0 0 env(safe-area-inset-bottom);background:transparent;border:none;gap:0;align-items:end;isolation:isolate;color:#e9ddf3; }
  .imm-liquid-shape { position:absolute;inset:0;width:100%;height:100%;z-index:-1;overflow:visible;filter:drop-shadow(0 -5px 16px #0e06133a);pointer-events:none; }
  .imm-liquid-nav :is(a,button).imm-liquid-tab { position:relative;display:grid;grid-template-rows:35px 20px;align-items:center;justify-items:center;min-height:60px;height:60px;margin:0;padding:0 3px 6px;border:0;border-radius:0;background:transparent;color:#c5b5d1;font:inherit;cursor:pointer;min-width:0; }
  .imm-liquid-icon { width:39px;height:39px;display:grid;place-items:center;position:relative;border-radius:50%;transition:transform .48s cubic-bezier(.22,1.58,.42,1),background .25s,color .25s; }
  .imm-liquid-icon svg { width:22px;height:22px; }
  .imm-liquid-nav .imm-liquid-tab:is([aria-current],.is-section) { background:none;color:#f0d7ff; }
  .imm-liquid-tab:is([aria-current],.is-section) .imm-liquid-icon { transform:translateY(-21px);background:#d7adff;color:#241133;box-shadow:0 5px 18px #9d54df60; }
  .imm-liquid-label { font-size:10px;font-weight:700;white-space:nowrap;line-height:1.15; }
  .imm-mobile-unread { position:absolute;right:-4px;top:-3px;background:#a800e8;color:white;border-radius:20px;min-width:16px;padding:2px 3px;font-size:9px; }
  .imm-liquid-menu { position:absolute;right:9px;bottom:calc(88px + env(safe-area-inset-bottom));width:min(270px,calc(100vw - 18px));padding:9px;background:#211929;border:1px solid #6c4a83;border-radius:24px;box-shadow:0 18px 44px #10071980; }
  .imm-liquid-menu a { display:flex;gap:10px;justify-content:flex-start;align-items:center;color:#e9dbf2;background:transparent;margin:0;padding:12px;border-radius:12px;min-height:44px; }
  .imm-mobile-notifications { margin:2px 0 4px; }
  .imm-mobile-campus { display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:12px;border:0;border-radius:12px;background:transparent;color:#e9dbf2;text-align:left;cursor:pointer; }
  .imm-mobile-campus:hover { background:#ffffff0b; }
  .imm-mobile-campus svg { width:20px;height:20px;flex:none; }
  .imm-mobile-notifications :deep(summary) { display:flex;align-items:center;gap:10px;min-height:44px;padding:12px;border:0;border-radius:12px;background:transparent;color:#e9dbf2; }
  .imm-mobile-notifications :deep(summary)::after { content:'Уведомления';font-weight:650; }
  .imm-mobile-notifications :deep(summary .icon) { width:20px;height:20px; }
  .imm-mobile-notifications :deep(details > div) { position:fixed;left:9px;right:9px;bottom:calc(88px + env(safe-area-inset-bottom));top:auto;width:auto;max-height:55dvh;overflow:auto; }
  .imm-liquid-menu a[aria-current] { background:#53366b;color:#fff; }.imm-liquid-menu a .icon { width:20px;height:20px; }.imm-liquid-menu a b{margin-left:auto;}
  .chat-layout .v4-mobile-nav.imm-liquid-nav { position:static; }
}
@media(prefers-reduced-motion:reduce){.imm-liquid-icon { transition:none; }}
</style>
