<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
import type {CampusFriend} from '#shared/opportunities';
const {data:session}=await useCampusAccount();
const {data:people,status,error,refresh}=await useFetch<CampusFriend[]>('/api/campus/friends',{key:'friends-directory',default:()=>[]});
const route=useRoute();
const query=ref(''),city=ref(''),tab=ref('all'),busy=ref(false),message=ref('');
const {data:locations}=await useFetch<Record<string,Record<string,string[]>>>('/api/locations',{default:()=>({})});
const cities=computed(()=>[...new Set([...Object.keys(locations.value||{}),...people.value.map(p=>p.city)].filter(Boolean))]);
const normalize=(value:string)=>value.toLowerCase().replace(/ё/g,'е');
let timer:ReturnType<typeof setInterval>|undefined;
onMounted(()=>{timer=setInterval(()=>{if(!document.hidden&&!busy.value&&status.value!=='pending')refresh();},8000);});onBeforeUnmount(()=>clearInterval(timer));
async function enableVisibility(){if(busy.value)return;busy.value=true;try{await $fetch('/api/account/profile',{method:'PATCH',body:{directoryVisible:true}});await refreshNuxtData(['campus-account','campus-home','campus-friends']);await refresh();message.value='Твой профиль теперь виден.';}catch{message.value='Не удалось включить видимость.';}finally{busy.value=false;}}
if(typeof route.query.person==='string' && /^\d+$/.test(route.query.person)) await navigateTo('/profile/'+route.query.person,{replace:true});
const filtered=computed(()=>people.value.filter(p=>(tab.value==='all'||p.state===tab.value)&&(tab.value!=='all'||!city.value||p.city===city.value)&&normalize(query.value).trim().split(/\s+/).every(word=>normalize([p.name,p.city,p.college,p.program,p.skills,p.interests].join(' ')).includes(word))));
const tabs=[{id:'all',label:'Все студенты'},{id:'friend',label:'Мои друзья'},{id:'incoming',label:'Входящие'},{id:'outgoing',label:'Отправленные'}];
async function change(person:CampusFriend,action:string){if(busy.value)return;busy.value=true;message.value='';try{await $fetch('/api/campus/friends',{method:'PUT',body:{peer:person.id,action}});await refresh();await refreshNuxtData(['campus-alerts','campus-home','campus-friends']);}catch{message.value='Не удалось изменить заявку. Обнови список.';}finally{busy.value=false;}}
async function chat(person:CampusFriend){if(busy.value)return;busy.value=true;message.value='';try{const result=await $fetch<{id:number}>('/api/chats',{method:'POST',body:{peer:person.id}});await navigateTo('/chats?id='+result.id);}catch{message.value='Не удалось открыть разговор.';}finally{busy.value=false;}}
useHead({title:'Друзья · IThub Socialnet'});
</script>
<template>
 <header class="v4-head"><div><h1>Твои люди</h1><p class="v4-muted">Знакомства, студенты кампуса и друзья</p></div><NuxtLink to="/chats" class="v4-button">Сообщения <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
 <div v-if="!session?.account" class="v4-panel v4-stack"><h2>Найди знакомых в IThub</h2><NuxtLink class="v4-button primary" to="/auth?next=/friends">Войти</NuxtLink></div>
 <template v-else>
  <div v-if="session?.account?.directoryVisible!==true" class="v4-panel v4-stack" style="margin-bottom:16px"><strong>Твоя анкета скрыта</strong><p>Чтобы тебя могли найти другие студенты, включи видимость.</p><button class="v4-button primary" :disabled="busy" @click="enableVisibility">Показывать мой профиль</button></div><div class="v4-toolbar"><select v-if="tab==='all'" v-model="city" aria-label="Город"><option value="">Все кампусы</option><option v-for="name in cities" :key="name">{{name}}</option></select><input v-model="query" type="search" placeholder="Имя, город или навык" aria-label="Поиск студентов"><button v-for="item in tabs" :key="item.id" class="v4-button" :aria-pressed="tab===item.id" @click="tab=item.id">{{item.label}} <small v-if="item.id!=='all'">{{people.filter(p=>p.state===item.id).length}}</small></button></div>
  <p v-if="message" class="v4-error">{{message}}</p>
  <p v-if="status==='pending'" class="v4-panel">Загружаем студентов…</p><p v-else-if="error" class="v4-panel">Не удалось загрузить список. <button class="v4-button" @click="refresh()">Повторить</button></p><div v-else-if="!filtered.length" class="v4-panel v4-stack"><h2>Пока никого нет</h2><p>Попробуй другой кампус или запрос. Видимость анкеты можно включить в настройках.</p><NuxtLink to="/settings" class="v4-link">Настройки приватности</NuxtLink></div>
  <div v-else class="v7-directory-grid"><article v-for="person in filtered" :key="person.id" class="v4-panel v4-stack v7-directory-card"><NuxtLink :to="'/profile/'+person.id" class="v5-friend-row"><span class="v5-person-avatar"><CampusAvatar :name="person.name" :avatar="person.avatar"/></span><div><strong>{{person.name}}</strong><small>{{person.city}} · {{person.program||person.college}}</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><p v-if="person.about">{{person.about}}</p><p v-if="person.skills" class="v4-muted">{{person.skills}}</p><span v-if="person.sameCity" class="v4-badge">Твой город</span><div class="v4-inline"><button v-if="person.state==='none'" class="v4-button primary" :disabled="busy" @click="change(person,'request')">Добавить в друзья</button><template v-else-if="person.state==='incoming'"><button class="v4-button primary" :disabled="busy" @click="change(person,'accept')">Принять</button><button class="v4-button" :disabled="busy" @click="change(person,'decline')">Отклонить</button></template><button v-else-if="person.state==='outgoing'" class="v4-button" :disabled="busy" @click="change(person,'cancel')">Отменить заявку</button><template v-else><button class="v4-button primary" :disabled="busy" @click="chat(person)">Написать</button><button class="v4-button" :disabled="busy" @click="change(person,'remove')">Удалить из друзей</button></template></div></article></div>
 </template>
</template>
