<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import type { CampusOpportunity } from '#shared/opportunities';
import { campusPath } from '#shared/opportunities';
const props = defineProps<{ events: CampusOpportunity[]; pending?: boolean; failed?: boolean }>();
const fallback = [
  { title: 'Учись создавать новое', description: 'Программирование и цифровой дизайн — направления профессионального образования ITHub.', image: '1181244', url: 'https://ithub.ru/obrazovanie/' },
  { title: 'От идеи к продукту', description: 'Создай свой проект и найди единомышленников в кампусе.', image: '3184432', url: '/projects' },
  { title: 'Вместе интереснее', description: 'Знакомься со студентами и объединяйся в команды.', image: '3184292', url: '/friends' },
  { title: 'Практика каждый день', description: 'Развивай навыки и участвуй в жизни своего колледжа.', image: '5474300', url: '/events' },
  { title: 'Твой голос важен', description: 'Предлагай инициативы для студенческой жизни.', image: '3184360', url: '/ideas' },
];
const slides=computed(()=>props.events.length?props.events.slice(0,5).map(e=>({title:e.title,description:e.description,image:e.photo||'/images/campus-v4/3184432.jpg',url:campusPath('events',e.id),category:e.category,meta:[campusDate(e.startsAt)||e.date,e.city].filter(Boolean).join(' · '),illustration:!e.photo||e.demo})):fallback.map(e=>({...e,image:'/images/campus-v4/'+e.image+'.jpg',category:'Жизнь колледжа',meta:'',illustration:true})));
const index=ref(0), hover=ref(false), focus=ref(false), reduced=ref(false), progress=ref(0);
const current=computed(()=>slides.value[index.value % slides.value.length]!);
let timer: ReturnType<typeof setInterval> | undefined;
let motion: MediaQueryList | undefined;
let startX = 0;
let dragging: { pointer: number; x: number } | undefined;
const dragOffset = ref(0);
const isDragging = ref(false);
function startDrag(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0 || slides.value.length < 2
    || (event.target instanceof Element && event.target.closest('button,a'))) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  dragging = { pointer: event.pointerId, x: event.clientX };
  isDragging.value = true;
}
function drag(event: PointerEvent) {
  if (dragging?.pointer !== event.pointerId) return;
  dragOffset.value = Math.max(-65, Math.min(65, (event.clientX - dragging.x) * .32));
}
function endDrag(event: PointerEvent) {
  if (dragging?.pointer !== event.pointerId) return;
  const delta = event.clientX - dragging.x;
  dragging = undefined;
  isDragging.value = false;
  dragOffset.value = 0;
  if (event.type === 'pointerup' && Math.abs(delta) > 48) move(delta < 0 ? 1 : -1);
}
function move(direction:number){index.value=(index.value+direction+slides.value.length)%slides.value.length;progress.value=0;}
function motionChange(){reduced.value=!!motion?.matches;}
watch(slides,()=>{index.value=0;progress.value=0;});
onMounted(()=>{motion=window.matchMedia('(prefers-reduced-motion: reduce)');motionChange();motion.addEventListener('change',motionChange);timer=setInterval(()=>{if(hover.value||focus.value||isDragging.value||reduced.value||document.hidden||slides.value.length<2)return;progress.value+=1;if(progress.value>=100)move(1);},65);});
onUnmounted(()=>{clearInterval(timer);motion?.removeEventListener('change',motionChange);});
function swipe(event:TouchEvent){const distance=(event.changedTouches[0]?.clientX||0)-startX;if(Math.abs(distance)>45)move(distance<0?1:-1);}
</script>
<template>
 <section class="v5-slider" :class="{ 'is-dragging': isDragging }" :style="{ '--slide-drag': dragOffset + 'px' }"
   @pointerdown="startDrag" @pointermove="drag" @pointerup="endDrag" @pointercancel="endDrag" @lostpointercapture="endDrag"
   aria-roledescription="карусель" aria-label="Жизнь колледжа" @mouseenter="hover=true" @mouseleave="hover=false" @focusin="focus=true" @focusout="focus=false" @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)" @touchstart.passive="startX=$event.touches[0]?.clientX||0" @touchend.passive="swipe">
   <Transition name="v5-slide"><img :key="current.image" :src="current.image" alt="" class="v5-slide-image" @error="($event.target as HTMLImageElement).style.opacity='0'"></Transition>
   <div class="v5-slide-shade"></div>
   <div class="v5-slide-top"><span>{{ current.category }}</span><span>{{ String(index+1).padStart(2,'0') }} / {{ String(slides.length).padStart(2,'0') }}</span></div>
   <div class="v5-slide-copy"><p v-if="pending">Загружаем афишу…</p><p v-else-if="failed">Афиша временно недоступна</p><Transition name="v5-copy" mode="out-in"><div :key="current.title"><p v-if="current.meta" class="v5-slide-meta">{{ current.meta }}</p><h2>{{ current.title }}</h2><p class="v5-slide-description">{{ current.description }}</p><NuxtLink :to="current.url" class="v5-slide-action">{{ events.length ? 'О мероприятии' : 'Подробнее' }} <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></Transition></div>
   <div class="v5-slide-bottom"><span v-if="current.illustration">Тематическая иллюстрация · Pexels</span><span v-else>ITHub · афиша</span><div v-if="slides.length>1" class="v5-slide-controls"><button aria-label="Предыдущий слайд" @click="move(-1)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 6-6 6 6 6"/></svg></button><button aria-label="Следующий слайд" @click="move(1)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m10 6 6 6-6 6"/></svg></button></div></div>
   <div class="v5-progress"><span :style="{width:progress+'%'}"></span></div>
 </section>
</template>


<style scoped>
@media (hover: hover) and (pointer: fine) {
  .v5-slider { cursor: grab; }
  .v5-slider.is-dragging { cursor: grabbing; }
}
@media (prefers-reduced-motion: no-preference) {
  .v5-slide-copy { translate: var(--slide-drag, 0) 0; transition: translate 230ms ease-out; }
  .is-dragging .v5-slide-copy { transition: none; }
}
</style>
