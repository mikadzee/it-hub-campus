<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
// Deterministic positions keep SSR and hydration identical.
const objects=[
  {x:66,y:1.9,size:38,kind:'heart',depth:1.1},{x:91,y:6,size:62,kind:'spark',depth:1.4},
  {x:92,y:8,size:31,kind:'spark',depth:.7},{x:76,y:12,size:45,kind:'cube',depth:1.3},
  {x:93,y:16,size:54,kind:'code',depth:.8},{x:3,y:21,size:48,kind:'ring',depth:1.2},
  {x:77,y:25,size:32,kind:'spark',depth:.5},{x:9,y:32,size:48,kind:'chat',depth:1.4},
  {x:95,y:37,size:48,kind:'heart',depth:1.1},{x:48,y:43,size:26,kind:'spark',depth:.65},
  {x:4,y:48,size:44,kind:'cube',depth:1.1},{x:91,y:54,size:50,kind:'ring',depth:1.4},
  {x:56,y:62,size:44,kind:'code',depth:.7},{x:95,y:68,size:34,kind:'spark',depth:.8},
  {x:6,y:75,size:45,kind:'heart',depth:1.15},{x:92,y:83,size:48,kind:'chat',depth:1.5},
  {x:15,y:92,size:34,kind:'spark',depth:.75},{x:76,y:95,size:52,kind:'ring',depth:.95},
];
const stars=Array.from({length:42},(_,i)=>({x:(i*37.31+8)%100,y:(i*19.73+2)%100,size:2+(i%5)*1.25,delay:-(i%10)*.6,duration:3.3+(i%6)*.9}));
</script>
<template>
  <div class="imm-atmosphere" aria-hidden="true">
    <div class="imm-cursor-glow"></div><div class="imm-nebula nebula-one"></div><div class="imm-nebula nebula-two"></div>
    <div class="imm-orbit orbit-a"></div><div class="imm-orbit orbit-b"></div>
    <i v-for="(star,i) in stars" :key="'star'+i" class="imm-dust" :style="{'--sx':star.x+'%','--sy':star.y+'%','--ss':star.size+'px','--sd':star.delay+'s','--st':star.duration+'s'}"></i>
    <div v-for="(item,i) in objects" :key="i" class="imm-float imm-object" :class="'object-'+item.kind" :style="{'--ox':item.x+'%','--oy':item.y+'%','--os':item.size+'px','--depth':item.depth,'--phase':(-i*.77)+'s','--period':(5+i%4*1.1)+'s'}">
      <div class="imm-object-parallax"><div class="imm-object-body">
        <svg v-if="item.kind==='spark'" viewBox="0 0 100 100"><path fill="currentColor" d="M50 0C55 30 70 45 100 50 70 55 55 70 50 100 45 70 30 55 0 50 30 45 45 30 50 0Z"/></svg>
        <svg v-else-if="item.kind==='heart'" viewBox="0 0 100 100"><path fill="currentColor" d="M50 88C38 77 5 53 5 29 5 5 35 0 50 21 65 0 95 5 95 29 95 53 62 77 50 88Z"/></svg>
        <span v-else-if="item.kind==='code'">&lt;/&gt;</span><SvgIcon v-else-if="item.kind==='chat'" icon="icon-chat"/>
      </div></div>
    </div>
  </div>
</template>
