<script setup lang="ts">
import { communityChatRoute } from '#shared/chat-conversations';
import { campusPath, campusLabels, type CampusHome } from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
import ImmersiveAnimatedCounter from "~/components/immersive/AnimatedCounter.vue";
import { useImmersiveMotion } from '~/composables/useImmersiveMotion';
const {data:session}=await useCampusAccount();
const account=computed(()=>session.value?.account);
const city=useState<string>('selected-campus',()=>account.value?.city||'');
const emptyHome = (): CampusHome => ({totals:{events:0,teams:0},events:[],ranking:[],people:[],teams:[],discussions:[],communities:[],news:[],activity:[]});
const {data:response,status,error,refresh}=await useFetch<CampusHome>('/api/campus/home',{query:{city},key:'campus-home',default:emptyHome});
const data = computed(() => response.value ?? emptyHome());
const friends=computed(()=>data.value.people.filter(p=>p.state==='friend'));
const recommendations=computed(()=>data.value.people.filter(p=>p.state==='none').sort((a,b)=>(b.matchScore||0)-(a.matchScore||0)).slice(0,3));
const upcoming=computed(()=>data.value.events.slice(0,3));
const people=computed(()=>[...friends.value.slice(0,3),...recommendations.value].slice(0,6));
const root=ref<HTMLElement>();
const motionRevision=computed(()=>data.value);
useImmersiveMotion(root,motionRevision);
const busy=ref(false), message=ref('');
const heroLines = [
  { text: 'Твой мир.', accentFrom: -1 },
  { text: 'Твои люди.', accentFrom: 5 },
  { text: 'Твоё будущее.', accentFrom: -1 },
];
const today=useState('campus-dashboard-date',()=>campusDate(new Date().toISOString()));
function entryDate(value?:string){if(!value||!Number.isFinite(Date.parse(value)))return '';return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'Europe/Moscow'}).format(new Date(value));}
async function writeTo(peer:number) {
 if(!account.value){await navigateTo('/auth?next=/friends');return;}
 if(busy.value)return;busy.value=true;message.value='';
 try{const chat=await $fetch<{id:number}>('/api/chats',{method:'POST',body:{peer}});await navigateTo('/chats?id='+chat.id);}catch{message.value='Не удалось открыть разговор.';}finally{busy.value=false;}
}
async function requestFriend(peer:number){
 if(!account.value){await navigateTo('/auth?next=/friends');return;}
 if(busy.value)return;busy.value=true;message.value='';
 try{await $fetch('/api/campus/friends',{method:'PUT',body:{peer,action:'request'}});await refresh();await refreshNuxtData('campus-friends');}catch{message.value='Не удалось отправить заявку.';}finally{busy.value=false;}
}
async function membership(slug:string,joined:boolean){
 if(!account.value){await navigateTo('/auth?next=/communities');return;}
 if(busy.value)return;busy.value=true;message.value='';
 try{await $fetch('/api/communities/'+slug+'/membership',{method:'PUT',body:{city:city.value,joined:!joined}});await refresh();}catch{message.value='Не удалось изменить участие.';}finally{busy.value=false;}
}
useHead({title:'Главная · IThub Socialnet'});
</script>
<template>
  <div ref="root" class="imm-home">
    <header class="imm-home-top">
      <span>{{ city || 'Все кампусы' }} <span class="imm-date">{{today}}</span></span>
    </header>
      <p v-if="error" class="imm-notice" role="alert">Не удалось загрузить кампус. <button @click="refresh()">Повторить</button></p>
      <p v-if="message" class="imm-notice" role="status">{{message}}</p>
      <section class="imm-hero">
        <div class="imm-hero-copy">
          <div class="imm-greeting"><span class="imm-greeting-avatar" v-if="account"><CampusAvatar :name="account.name" :avatar="account.avatar"/></span>{{account?'Привет, '+account.name.split(' ')[0]+'!':'Добро пожаловать в IThub!'}}</div>
          <h1 class="imm-hero-title" aria-label="Твой мир. Твои люди. Твоё будущее.">
            <span v-for="(line, lineIndex) in heroLines" :key="line.text" class="imm-title-line" :class="{ 'imm-title-final': lineIndex === 2 }" aria-hidden="true">
              <span class="imm-title-letters"><span v-for="(letter, letterIndex) in Array.from(line.text)" :key="letterIndex" class="imm-title-char" :class="{ 'imm-title-accent': line.accentFrom >= 0 && letterIndex >= line.accentFrom }">{{ letter === ' ' ? '\u00a0' : letter }}</span></span>
            </span>
          </h1>
          <p>Знакомься, создавай проекты и находи единомышленников в своём кампусе.</p>
          <div class="imm-actions"><NuxtLink class="imm-cta imm-cta-primary" to="/friends">Найти своих <SvgIcon icon="icon-users"/></NuxtLink><NuxtLink class="imm-cta" to="/projects">Исследовать проекты</NuxtLink></div>
        </div>
        <div class="imm-hero-visual" aria-hidden="true"><div class="imm-hero-parallax"><div class="imm-hero-art">
          <div class="imm-hero-halo"></div>
          <div class="imm-hero-loop"></div>
          <div class="imm-hero-photo photo-main"><img src="/images/campus-v4/3184325.jpg" alt="" fetchpriority="high"/></div>
          <div class="imm-hero-photo photo-small"><img src="/images/campus-v4/3184292.jpg" alt=""/></div>
          <div class="imm-hero-sticker"><span>&lt;/&gt;</span></div>
          <div class="imm-hero-petal"></div>
          <i class="imm-hero-spark spark-primary"></i><i class="imm-hero-spark spark-small"></i><i class="imm-hero-spark spark-low"></i><i class="imm-hero-spark spark-tiny"></i>
        </div></div></div>
      </section>
      <div class="imm-stats">
        <NuxtLink to="/events"><strong><ImmersiveAnimatedCounter :value="data.totals.events"/></strong><span>Ближайшие события</span><SvgIcon icon="icon-calendar"/></NuxtLink>
        <NuxtLink to="/projects?tab=open"><strong><ImmersiveAnimatedCounter :value="data.totals.teams"/></strong><span>Открытый набор</span><SvgIcon icon="icon-folder"/></NuxtLink>
        <NuxtLink to="/friends"><strong><ImmersiveAnimatedCounter :value="friends.length"/></strong><span>Твои друзья</span><SvgIcon icon="icon-users"/></NuxtLink>
      </div>
      <section class="imm-section imm-projects" data-imm-scene="projects">
        <header class="imm-section-head"><div><h2>Идеи становятся<br><em>проектами.</em></h2><p>Работы студентов в центре внимания</p></div><NuxtLink to="/projects/create" class="imm-cta">Создать проект</NuxtLink></header>
        <p v-if="status==='pending'" class="imm-empty-copy">Загружаем проекты…</p>
        <div v-else-if="data.ranking.length" class="imm-project-grid">
          <article v-for="(entry,i) in data.ranking.slice(0,3)" :key="entry.project.id" class="imm-project" :style="{'--project-index':i}">
            <NuxtLink :to="campusPath('projects',entry.project.id)" class="imm-project-image">
              <img :src="entry.project.photo||['/images/campus-v4/1181244.jpg','/images/campus-v4/196644.jpg','/images/campus-v4/265087.jpg'][i]" alt="" loading="lazy"/>
              <span v-if="entry.rank" class="imm-rank">#{{entry.rank}}</span>
            </NuxtLink>
            <div class="imm-project-info"><div class="imm-project-meta"><span>{{entry.project.category}}</span><span>{{entry.score}} балл.</span></div><NuxtLink :to="campusPath('projects',entry.project.id)"><h3>{{entry.project.title}}</h3></NuxtLink><p>{{entry.project.description}}</p><div class="imm-tags"><span v-for="tag in entry.project.tags.slice(0,3)" :key="tag">{{tag}}</span></div><NuxtLink v-if="entry.project.owner" :to="'/profile/'+entry.project.owner" class="imm-author">{{entry.project.author||'Автор проекта'}}</NuxtLink></div>
          </article>
        </div>
        <div v-else class="imm-project-empty"><div><h3>Место для твоей идеи</h3><p>Опубликуй первый проект и собери команду.</p><NuxtLink class="imm-cta imm-cta-primary" to="/projects/create">Создать проект</NuxtLink></div><div class="imm-empty-cover"><img src="/images/campus-v4/196644.jpg" alt="Тематическое фото рабочего пространства" loading="lazy"/></div></div>
        <NuxtLink to="/projects" class="imm-cta imm-project-more">Смотреть ещё <SvgIcon icon="icon-arrow-up-right"/></NuxtLink>
      </section>
      <section class="imm-section imm-people" data-imm-scene="people">
        <header class="imm-section-head"><div><h2>Найди <em>своих.</em></h2><p>Друзья и студенты твоего кампуса</p></div><NuxtLink to="/friends" class="imm-cta">Все люди</NuxtLink></header>
        <div v-if="people.length" class="imm-people-grid">
          <article v-for="(person,i) in people" :key="person.id" class="imm-person" :style="{'--person-index':i}">
            <NuxtLink :to="'/profile/'+person.id" class="imm-person-link"><span class="imm-avatar"><CampusAvatar :name="person.name" :avatar="person.avatar"/></span><strong>{{person.name}}</strong><small>{{person.program||person.city||person.reason}}</small></NuxtLink>
            <div class="imm-person-actions"><button v-if="person.state==='none'" :disabled="busy" @click="requestFriend(person.id)">Добавить</button><button :disabled="busy" :aria-label="'Написать '+person.name" @click="writeTo(person.id)"><SvgIcon icon="icon-chat"/></button></div>
          </article>
        </div>
        <div v-else class="imm-people-empty"><div class="imm-collage"><img src="/images/campus-v4/3184292.jpg" alt="Студенты за совместной работой" loading="lazy"/><span><SvgIcon icon="icon-users"/></span></div><div><h3>{{account?'Твоя компания начинается здесь':'Больше возможностей вместе'}}</h3><p>{{account?'Пока нет новых рекомендаций. Найди знакомых, с которыми интересно учиться.':'Войди, чтобы находить студентов и получать рекомендации.'}}</p><NuxtLink :to="account?'/friends':'/auth?next=/friends'" class="imm-cta imm-cta-primary">Найти студентов</NuxtLink></div></div>
      </section>
      <section class="imm-section imm-events" data-imm-scene="events">
        <header class="imm-section-head"><div><h2>Жизнь <em>кампуса.</em></h2><p>Встречи, события и новые впечатления</p></div><NuxtLink to="/events" class="imm-cta">Вся афиша</NuxtLink></header>
        <div v-if="upcoming.length" class="imm-event-grid">
          <NuxtLink v-for="(event,i) in upcoming" :key="event.id" class="imm-event" :to="campusPath('events',event.id)">
            <div class="imm-event-media"><img :src="event.photo||['/images/campus-v4/3184432.jpg','/images/campus-v4/5474300.jpg','/images/campus-v4/3184360.jpg'][i]" alt="" loading="lazy"/><span class="imm-event-date">{{entryDate(event.startsAt)||event.date||'Скоро'}}</span></div><div class="imm-event-info"><span>{{event.category}}</span><h3>{{event.title}}</h3><p>{{[event.time,event.place,event.city].filter(Boolean).join(' · ')}}</p><span v-if="data.activity.some(a=>a.catalog==='events'&&a.id===event.id&&a.action==='register')" class="imm-tag">Ты записан</span></div>
          </NuxtLink>
        </div>
        <div v-else class="imm-event-empty"><CampusLifeSlider :events="data.events" :pending="status==='pending'" :failed="!!error"/><div><h3>Афиша пока свободна</h3><p>События появятся здесь после публикации.</p><NuxtLink to="/events" class="imm-cta">Смотреть мероприятия</NuxtLink></div></div>
      </section>
      <section class="imm-section imm-discussions" data-imm-scene="dialogue">
        <header class="imm-section-head"><div><h2>Есть что <em>обсудить?</em></h2><p>Идеи, вопросы и мнения студентов</p></div><NuxtLink to="/ideas" class="imm-cta">Все идеи</NuxtLink></header>
        <div v-if="data.discussions.length" class="imm-dialogue">
          <article v-for="idea in data.discussions" :key="idea.id" class="imm-message"><NuxtLink v-if="idea.owner" :to="'/profile/'+idea.owner" class="imm-msg-avatar"><CampusAvatar :name="idea.author||idea.title" :avatar="idea.authorAvatar"/></NuxtLink><span v-else class="imm-msg-avatar"><SvgIcon icon="icon-idea"/></span><NuxtLink :to="campusPath('initiatives',idea.id)"><small>{{idea.category}} · {{idea.comments}} комм.</small><h3>{{idea.title}}</h3><p>{{idea.latest||idea.description}}</p></NuxtLink></article>
        </div>
        <div v-else class="imm-discussion-empty"><div class="imm-bubble-art" aria-hidden="true"><SvgIcon icon="icon-chat"/><SvgIcon icon="icon-idea"/></div><div><h3>Начни разговор</h3><p>Предложи идею для колледжа — здесь появится обсуждение.</p><NuxtLink to="/ideas" class="imm-cta imm-cta-primary">Предложить идею</NuxtLink></div></div>
      </section>
      <section class="imm-section imm-network" data-imm-scene="network">
        <header class="imm-section-head"><div><h2>Вместе <em>больше.</em></h2><p>Команды и сообщества по интересам</p></div><NuxtLink to="/communities" class="imm-cta">Все сообщества</NuxtLink></header>
        <div class="imm-network-grid">
          <div class="imm-network-teams"><h3>Ищут в команду</h3><NuxtLink v-for="team in data.teams" :key="team.id" :to="campusPath('projects',team.id)" class="imm-network-item imm-role"><span class="imm-team-letter">{{team.title.slice(0,2)}}</span><div><strong>{{team.openRole}}</strong><p>{{team.title}}</p><div class="imm-tags"><span v-for="tag in team.tags.slice(0,3)" :key="tag">{{tag}}</span></div></div></NuxtLink><p v-if="!data.teams.length">Открытые роли появятся после публикации проектов.</p><NuxtLink to="/projects?tab=open" class="imm-cta">Найти команду</NuxtLink></div>
          <div class="imm-communities"><article v-for="community in data.communities.slice(0,4)" :key="community.slug" class="imm-network-item imm-community"><NuxtLink :to="'/communities?topic='+community.slug"><SvgIcon :icon="community.icon"/><h3>{{community.title}}</h3><p>{{community.summary}}</p></NuxtLink><small>{{community.members}} участ. · {{community.topics.length}} тем</small><NuxtLink v-if="community.joined" :to="communityChatRoute(community.slug,city)" class="imm-cta">Открыть чат</NuxtLink><button v-else :disabled="busy" class="imm-cta" @click="membership(community.slug,false)">Вступить</button></article><p v-if="!data.communities.length">Сообщества появятся здесь после публикации.</p></div>
        </div>
      </section>
      <section class="imm-section imm-news"><header class="imm-section-head"><div><h2>Что нового.</h2><p>Последние обновления IThub</p></div></header><div v-if="data.news.length" class="imm-news-grid"><article v-for="entry in data.news" :key="entry.catalog+entry.item.id"><small>{{campusLabels[entry.catalog]}} · {{entryDate(entry.item.createdAt)}}</small><h3><NuxtLink v-if="entry.catalog!=='announcements'" :to="campusPath(entry.catalog,entry.item.id)">{{entry.item.title}}</NuxtLink><span v-else>{{entry.item.title}}</span></h3><p>{{entry.item.description}}</p></article></div><p v-else>Новые записи будут появляться здесь после публикации.</p></section>
      <footer class="imm-footer"><span>IThub Socialnet</span><a href="https://ithub.ru/obrazovanie/" target="_blank" rel="noopener noreferrer">О колледже</a></footer>
  </div>
</template>
<style lang="less">
@import "../assets/styles/campus-immersive.less";
</style>
