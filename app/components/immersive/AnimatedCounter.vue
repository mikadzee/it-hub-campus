<script setup lang="ts">
const props=defineProps<{value:number}>();
const display=ref(props.value);
const target=ref<HTMLElement>();
let observer:IntersectionObserver|undefined, frame=0, visible=false, reduced:MediaQueryList|undefined;
function animate(reset=false){
  cancelAnimationFrame(frame);
  if(!visible)return;
  const to=Math.max(0,Number(props.value)||0);
  if(reduced?.matches){display.value=to;return;}
  const from=reset?0:display.value;
  display.value=from;
  const start=performance.now();
  function tick(now:number){
    const t=Math.min(1,(now-start)/1050);
    display.value=Math.round(from+(to-from)*(1-Math.pow(1-t,4)));
    if(t<1)frame=requestAnimationFrame(tick);
  }
  if(from!==to)frame=requestAnimationFrame(tick);
}
function reduce(){if(reduced?.matches){cancelAnimationFrame(frame);display.value=props.value;}}
onMounted(()=>{
  reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  reduced.addEventListener('change',reduce);
  if(reduced.matches){visible=true;return;}
  display.value=0;
  observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){visible=true;observer?.disconnect();animate(true);}
  },{threshold:.25});
  if(target.value)observer.observe(target.value);
});
watch(()=>props.value,()=>animate());
onBeforeUnmount(()=>{observer?.disconnect();cancelAnimationFrame(frame);reduced?.removeEventListener('change',reduce);});
</script>
<template><span ref="target" class="imm-count-value" :aria-label="String(value)">{{display}}</span></template>
<style scoped>
.imm-count-value {font:inherit!important;color:inherit!important;letter-spacing:inherit!important;display:inline-block;font-variant-numeric:tabular-nums;}
</style>
