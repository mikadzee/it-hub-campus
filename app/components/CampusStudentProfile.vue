<script setup lang="ts">
import { canModerate } from '#shared/campus-roles';
import {profileCovers,defaultCover} from '#shared/profile-covers';
import {studentPath,type StudentProfile} from '#shared/student-profile';
import {campusPath,campusLabels} from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
const props=defineProps<{personId:string}>();
const {data:session}=await useCampusAccount();
const viewer=computed(()=>session.value?.account);
const {data:person,status,error,refresh}=await useFetch<StudentProfile>(()=>'/api/campus/profiles/'+encodeURIComponent(props.personId));
const avatarDialog = ref<InstanceType<typeof import('~/components/CampusProfileAvatarDialog.vue').default>>();
const connections = ref<InstanceType<typeof import('~/components/CampusConnectionsDialog.vue').default>>();
const coverPicker=ref<InstanceType<typeof import('~/components/CampusCoverPicker.vue').default>>();
const cover=computed(()=>profileCovers.find(c=>c.id===person.value?.cover)||profileCovers.find(c=>c.id===defaultCover)!);
const customUrl=computed(()=>person.value?.cover==='custom'?'/api/campus/profiles/'+person.value.id+'/cover?v='+encodeURIComponent(person.value.coverVersion||''):'');
const coverImage=computed(()=>customUrl.value|| (cover.value.image?'/images/profile-covers/'+cover.value.image:''));
const busy=ref(false),message=ref(''),failed=ref(false),allFriends=ref(false),allProjects=ref(false);
const friendRows=computed(()=>person.value?.friends.slice(0,allFriends.value?undefined:6)||[]);
const projectRows=computed(()=>person.value?.projects.slice(0,allProjects.value?undefined:4)||[]);
async function friendship(action:string){
 if(!person.value||busy.value)return;
 if(!viewer.value){await navigateTo('/auth?next='+encodeURIComponent(studentPath(person.value.id)));return;}
 busy.value=true;message.value='';failed.value=false;
 try{await $fetch('/api/campus/friends',{method:'PUT',body:{peer:person.value.id,action}});await refresh();await refreshNuxtData(['campus-friends','campus-home','campus-alerts','friends-directory']);message.value=action==='request'?'Заявка отправлена':action==='accept'?'Теперь вы друзья':'Список друзей обновлён';}
 catch{failed.value=true;message.value='Не удалось выполнить действие. Повтори попытку.';}
 finally{busy.value=false;}
}
async function updateFollow(change: { following?: boolean; muted?: boolean }) {
  if (!person.value || busy.value) return;
  if (!viewer.value) { await navigateTo('/auth?next=' + encodeURIComponent(studentPath(person.value.id))); return; }
  busy.value = true;
  failed.value = false;
  message.value = '';
  try {
    await $fetch('/api/campus/follows', { method: 'PUT', body: { peer: person.value.id, ...change } });
    await Promise.all([refresh(), refreshNuxtData('campus-following-feed')]);
  } catch { failed.value = true; message.value = 'Не удалось обновить подписку.'; }
  finally { busy.value = false; }
}
async function chat(){
 if(!person.value||busy.value)return;busy.value=true;message.value='';failed.value=false;
 try{const response=await $fetch<{id:number}>('/api/chats',{method:'POST',body:{peer:person.value.id}});await navigateTo('/chats?id='+response.id);}
 catch(error){failed.value=true;message.value=campusWritingError(error) ?? 'Не удалось открыть разговор.';}finally{busy.value=false;}
}
async function coverSaved(){await refresh();message.value='Обложка обновлена';failed.value=false;}
watch(()=>props.personId,()=>{allFriends.value=false;allProjects.value=false;message.value='';});
useHead({title:computed(()=>person.value?person.value.name+' · IThub Socialnet':'Профиль · IThub Socialnet')});
</script>
<template>
 <div class="v7-profile">
  <div v-if="status==='pending'" class="v7-profile-skeleton" aria-label="Загрузка профиля"><div></div><span></span><p></p><p></p></div>
  <div v-else-if="error||!person" class="v4-panel v4-stack"><h1>Профиль недоступен</h1><p class="v4-muted">{{!viewer&&personId==='me'?'Войди, чтобы открыть свой профиль.':'Студент мог скрыть анкету или профиль больше недоступен.'}}</p><NuxtLink v-if="!viewer" :to="'/auth?next='+encodeURIComponent(personId==='me'?'/profile':studentPath(personId))" class="v4-button primary">Войти</NuxtLink><NuxtLink v-else to="/friends" class="v4-link">К студентам <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><button v-if="error&&error.statusCode!==404&&error.statusCode!==401" class="v4-button" @click="refresh()">Повторить</button></div>
  <template v-else>
   <header class="v7-profile-header">
    <div class="v7-profile-banner" :style="{background:cover.color}">
     <img v-if="coverImage" :src="coverImage" alt="" class="v7-profile-cover" fetchpriority="high"><div class="v7-cover-shade"></div>
     <button v-if="person.own" class="v7-cover-edit" type="button" @click="coverPicker?.open()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="8.5" r="1.5"/></svg> Изменить обложку</button>
    </div>
    <div class="v7-identity">
     <component :is="person.own ? 'button' : 'div'" class="v7-avatar profile-avatar-control"
       :type="person.own ? 'button' : undefined" :aria-label="person.own ? 'Изменить аватар' : undefined"
       :style="{ '--avatar-hue': String(person.id*47%360) }" @click="person.own && avatarDialog?.open()">
       <CampusAvatar :name="person.name" :avatar="person.avatar"/>
       <span v-if="person.own" class="profile-avatar-edit"><SvgIcon icon="icon-settings" /></span>
     </component>
     <div class="v7-name"><div v-if="person.own" class="v7-caption">Мой профиль</div><h1>{{person.name}}</h1><span v-if="person.moderator" class="v4-badge">Модератор</span><span v-else-if="person.organizer" class="v4-badge">Организатор</span><p>{{[person.program,person.city,person.college,person.course?person.course+' курс':'',person.group].filter(Boolean).join(' · ')}}</p></div>
     <div class="v7-profile-actions" v-if="person.own"><NuxtLink to="/settings" class="v4-button primary">Редактировать профиль</NuxtLink><NuxtLink to="/friends" class="v4-button">Друзья</NuxtLink></div>
     <div v-else class="v7-profile-actions">
      <button type="button" class="v4-button" :class="{primary: !person.subscribed}" :disabled="busy" @click="updateFollow({ following: !person.subscribed })">{{person.subscribed ? 'Вы подписаны' : 'Подписаться'}}</button>
      <button v-if="person.subscribed" type="button" class="v4-button follow-bell" :aria-label="person.subscriptionMuted ? 'Включить уведомления автора' : 'Заглушить уведомления автора'" :title="person.subscriptionMuted ? 'Уведомления выключены' : 'Уведомления включены'" :aria-pressed="!person.subscriptionMuted" :disabled="busy" @click="updateFollow({muted: !person.subscriptionMuted})"><SvgIcon icon="icon-bell" /></button>
      <button v-if="person.relationship==='none'" class="v4-button primary" :disabled="busy" @click="friendship('request')">Добавить в друзья</button>
      <template v-else-if="person.relationship==='incoming'"><button class="v4-button primary" :disabled="busy" @click="friendship('accept')">Принять заявку</button><button class="v4-button" :disabled="busy" @click="friendship('decline')">Отклонить</button></template>
      <button v-else-if="person.relationship==='outgoing'" class="v4-button" :disabled="busy" @click="friendship('cancel')">Заявка отправлена · отменить</button>
      <template v-else><span class="v7-friend-state"><CampusGlyph name="check" /> Друзья</span><button class="v4-button" :disabled="busy" @click="friendship('remove')">Удалить</button></template>
      <NuxtLink v-if="canModerate(viewer?.role) && (!person.moderator || viewer?.role === 'admin')" :to="{path:'/admin',query:{user:person.id}}" class="v4-button"><CampusGlyph name="shield" /> Модерация</NuxtLink>
      <button v-if="person.canMessage" class="v4-button" :disabled="busy" @click="chat"><SvgIcon icon="icon-chat"/> Написать</button>
     </div>
    </div>
    <div class="v7-profile-meta"><div class="v7-introduction"><h2>О себе</h2><p>{{person.about||(person.own?'Добавь пару слов о себе в настройках.':'Описание пока не добавлено.')}}</p><a v-if="person.link" :href="person.link" target="_blank" rel="noopener noreferrer" class="v4-link">Портфолио <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></a></div><div class="v7-profile-counts"><button type="button" @click="connections?.open('followers')"><strong>{{person.followers}}</strong><span>Подписчики</span></button><button type="button" @click="connections?.open('following')"><strong>{{person.followingCount}}</strong><span>Подписки</span></button><div><strong>{{person.projects.length}}</strong><span>Проекты</span></div><div v-if="person.friendCount!==null"><strong>{{person.friendCount}}</strong><span>Друзья</span></div><div><strong>{{person.ideas.length}}</strong><span>Идеи</span></div></div></div>
    <div v-if="person.skills.length||person.interests.length" class="v7-profile-tags"><div v-if="person.skills.length"><h3>Навыки</h3><span v-for="tag in person.skills" :key="tag">{{tag}}</span></div><div v-if="person.interests.length"><h3>Интересы</h3><span v-for="tag in person.interests" :key="tag">{{tag}}</span></div></div>
   </header>
   <p v-if="message" :class="['v7-feedback',{'v4-error':failed}]" role="status">{{message}}</p>
   <div class="v7-profile-columns">
     <section class="v7-block v8-profile-projects"><div class="v7-section-heading"><div><h2>Проекты</h2><p class="v4-muted">Созданные и совместные работы</p></div><NuxtLink v-if="person.own" to="/projects/create" class="v4-link">Создать <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div>
      <div v-if="projectRows.length" class="v7-project-grid"><NuxtLink v-for="project in projectRows" :key="project.id" :to="campusPath('projects',project.id)" class="v7-project-card"><div class="v7-project-picture"><img v-if="project.photo" :src="project.photo" alt="" loading="lazy"><span v-else>{{project.title.slice(0,2).toUpperCase()}}</span><small>{{project.status||project.category}}</small></div><div class="v7-project-info"><h3>{{project.title}} <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></h3><p>{{project.description}}</p><div class="v4-inline"><span v-for="tag in project.tags.slice(0,4)" :key="tag" class="v4-badge">{{tag}}</span></div></div></NuxtLink></div>
      <div v-else class="v7-empty"><SvgIcon icon="icon-folder"/><div><h3>Портфолио ещё формируется</h3><p>{{person.own?'Добавь первый проект и собери команду.':'Здесь появятся опубликованные проекты студента.'}}</p><NuxtLink v-if="person.own" to="/projects/create" class="v4-link">Создать проект <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></div>
      <button v-if="person.projects.length>4" class="v4-button v7-more" @click="allProjects=!allProjects">{{allProjects?'Свернуть':'Все проекты ('+person.projects.length+')'}}</button>
     </section>
     <section class="v7-block v8-profile-friends"><div class="v7-section-heading"><h2>Друзья <span v-if="person.friendCount!==null" class="v7-count">{{person.friendCount}}</span></h2><NuxtLink v-if="person.own" to="/friends" class="v4-link">Найти <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div>
      <div v-if="friendRows.length" class="v7-friends-grid"><NuxtLink v-for="friend in friendRows" :key="friend.id" :to="studentPath(friend.id)"><span class="v7-small-avatar" :style="{'--avatar-hue':String(friend.id*47%360)}"><CampusAvatar :name="friend.name" :avatar="friend.avatar"/></span><strong>{{friend.name}}</strong><small>{{friend.program||friend.city}}</small></NuxtLink></div>
      <div v-else class="v7-friends-empty"><div class="v7-avatar-cluster"><span><SvgIcon icon="icon-profile"/></span><span><SvgIcon icon="icon-users"/></span><span><SvgIcon icon="icon-profile"/></span></div><p>{{person.friendCount===null?'Список друзей скрыт настройками приватности.':person.own?'Найди знакомых в своём кампусе.':'Друзей пока нет.'}}</p><NuxtLink v-if="person.own" to="/friends" class="v4-button">Найти студентов</NuxtLink></div>
      <button v-if="person.friends.length>6" class="v4-button v7-more" @click="allFriends=!allFriends">{{allFriends?'Свернуть':'Показать всех'}}</button>
     </section>
    <div class="v7-profile-main">
     <section v-if="person.ideas.length||person.own" class="v7-block"><div class="v7-section-heading"><h2>Идеи студентов</h2><NuxtLink v-if="person.own" to="/ideas" class="v4-link">Все идеи <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div><NuxtLink v-for="idea in person.ideas" :key="idea.id" :to="campusPath('initiatives',idea.id)" class="v7-detail-row"><SvgIcon icon="icon-idea"/><div><strong>{{idea.title}}</strong><small>{{idea.status}} · {{idea.category}}</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><p v-if="!person.ideas.length" class="v4-muted">Здесь появятся твои предложения.</p></section>
     <section v-if="person.events.length||person.own" class="v7-block"><div class="v7-section-heading"><h2>Мероприятия</h2><NuxtLink v-if="person.own" to="/events?tab=mine" class="v4-link">Мои записи <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div><NuxtLink v-for="event in person.events" :key="event.id" :to="campusPath('events',event.id)" class="v7-detail-row"><SvgIcon icon="icon-calendar"/><div><strong>{{event.title}}</strong><small>{{campusDate(event.startsAt)||event.date}}</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><p v-if="!person.events.length" class="v4-muted">Пока нет записей на мероприятия.</p></section>
     <section v-if="person.own" class="v7-block"><div class="v7-section-heading"><h2>Мои заявки</h2><NuxtLink to="/projects?tab=applied" class="v4-link">Все заявки <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div><NuxtLink v-for="entry in person.applications" :key="entry.catalog+entry.id" :to="campusPath(entry.catalog,entry.id)" class="v7-detail-row"><SvgIcon icon="icon-folder"/><div><strong>{{person.projects.find(p=>p.id===entry.id)?.title||campusLabels[entry.catalog]}}</strong><small>{{{pending:'На рассмотрении',accepted:'Принята',rejected:'Отклонена'}[entry.status]||entry.status}}</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><p v-if="!person.applications.length" class="v4-muted">Поданных заявок пока нет.</p></section>
    </div>
    <aside class="v7-profile-side">

     <section v-if="person.communities.length" class="v7-block"><div class="v7-section-heading"><h2>Сообщества</h2></div><NuxtLink v-for="item in person.communities" :key="item.slug+item.city" :to="{path:'/communities',query:{topic:item.slug,city:item.city}}" class="v7-detail-row"><SvgIcon icon="icon-users"/><div><strong>{{item.title}}</strong><small>{{item.city||'Все кампусы'}}</small></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></section>
     <section v-if="person.achievements.length" class="v7-block"><h2>Достижения</h2><div v-for="item in person.achievements" :key="item.id" class="v7-detail-row"><span>✦</span><div><strong>{{item.title}}</strong><small>{{item.description}}</small></div></div></section>
    </aside>
   </div>
   <CampusConnectionsDialog ref="connections" :profile-id="person.id" :viewer-id="viewer?.id" @changed="refresh"/>
   <CampusProfileAvatarDialog v-if="person.own" ref="avatarDialog" :name="person.name" :avatar="person.avatar" @saved="refresh"/>
   <CampusCoverPicker v-if="person.own" ref="coverPicker" :cover="person.cover" :custom-url="customUrl" @saved="coverSaved"/>
  </template>
 </div>
</template>

<style scoped>
.v7-profile-banner .v7-profile-cover { transform:none; }
.v7-cover-shade { background:linear-gradient(180deg,transparent 58%,#1c152055 89%,#1c152099); }
@media (hover:hover) {
  .v7-profile-banner .v7-cover-edit { opacity:0; transform:translateY(3px); transition:opacity .15s, transform .15s; }
  .v7-profile-banner:is(:hover,:focus-within) .v7-cover-edit { opacity:1; transform:none; }
}
@media (prefers-reduced-motion:reduce) { .v7-profile-banner .v7-cover-edit { transform:none; transition:none; } }
.v7-profile-header { box-shadow: 0 2px 3px #24183412, 0 9px 18px -8px #2c20392b, 0 23px 42px -26px #2c203949; }
.profile-avatar-control { isolation:isolate; display:grid; overflow:hidden; padding:0; border:0; }
button.profile-avatar-control { cursor:pointer; }
.profile-avatar-edit { position:absolute; inset:auto 0 0; display:grid; place-items:center; height:30%; background:#28133490; color:white; opacity:0; transition:opacity .15s ease; }
.profile-avatar-edit svg, .follow-bell svg { width:17px; height:17px; }
.profile-avatar-control:is(:hover,:focus-visible) .profile-avatar-edit { opacity:1; }
.v7-profile-counts button { display:grid; justify-items:start; text-align:start; border:0; background:none; color:inherit; cursor:pointer; }
.v7-profile-counts button:hover strong { color:var(--v4-primary); }
.follow-bell[aria-pressed=true] { color:var(--v4-primary); background:var(--v4-soft); border-color:var(--v4-line); }
@media (hover:none) { .profile-avatar-edit { opacity:1; } }
@media (max-width:560px) { .v7-profile-counts { flex-wrap:wrap; row-gap:10px; } }
</style>
