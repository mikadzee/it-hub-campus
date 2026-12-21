<script setup lang="ts">
import { communityChatRoute } from '#shared/chat-conversations';
import { campusPath, campusLabels, type CampusHome } from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
const {data:session}=await useCampusAccount();
const account=computed(()=>session.value?.account);
const city=useState<string>('selected-campus',()=>account.value?.city||'');
const emptyHome = (): CampusHome => ({totals:{events:0,teams:0},events:[],ranking:[],people:[],teams:[],discussions:[],communities:[],news:[],activity:[]});
const {data:response,status,error,refresh}=await useFetch<CampusHome>('/api/campus/home',{query:{city},key:'campus-home',default:emptyHome});
const data = computed(() => response.value ?? emptyHome());
const feedTab = ref<'recommended' | 'following'>('recommended');
const { data: following, execute: loadFollowing, status: followingStatus, error: followingError } =
  await useFetch<{ people: { id: number; name: string; avatar?: string }[]; items: { id: string; title: string; author?: string; catalog: 'projects' | 'events' | 'initiatives'; createdAt?: string; path: string }[] }>
  ('/api/campus/follows', { key: 'campus-following-feed', immediate: false });
watch(feedTab, tab => { if (tab === 'following' && account.value) void loadFollowing(); });
const friends=computed(()=>data.value.people.filter(p=>p.state==='friend'));
const recommendations=computed(()=>data.value.people.filter(p=>p.state==='none').sort((a,b)=>(b.matchScore||0)-(a.matchScore||0)).slice(0,3));
const upcoming=computed(()=>data.value.events.slice(0,3));
const busy=ref(false), message=ref('');
const today=useState('campus-dashboard-date',()=>campusDate(new Date().toISOString()));
function entryDate(value?:string){if(!value||!Number.isFinite(Date.parse(value)))return '';return new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',timeZone:'Europe/Moscow'}).format(new Date(value));}
async function writeTo(peer:number) {
 if(busy.value)return;busy.value=true;message.value='';
 try{const chat=await $fetch<{id:number}>('/api/chats',{method:'POST',body:{peer}});await navigateTo('/chats?id='+chat.id);}catch{message.value='Не удалось открыть разговор.';}finally{busy.value=false;}
}
async function requestFriend(peer:number){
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
 <div class="v5-home v6-home">
  <header class="v5-welcome"><div><p class="v4-muted">{{today}} · {{city||'Все кампусы'}}</p><h1>{{account?'Привет, '+account.name.split(' ')[0]+'!':'Твой кампус, твои возможности.'}}</h1></div><NuxtLink to="/events?view=calendar" class="v4-button"><SvgIcon icon="icon-calendar"/> Календарь</NuxtLink></header>
  <nav class="v4-inline feed-switch" aria-label="Лента">
    <button class="v4-button" type="button" :aria-pressed="feedTab === 'recommended'" @click="feedTab = 'recommended'">Для вас</button>
    <button class="v4-button" type="button" :aria-pressed="feedTab === 'following'" @click="feedTab = 'following'">Подписки</button>
  </nav>
  <section v-if="feedTab === 'following'" class="v4-panel v4-stack following-feed">
    <h2>Публикации подписок</h2>
    <NuxtLink v-if="!account" class="v4-link" to="/auth">Войти, чтобы смотреть подписки</NuxtLink>
    <p v-else-if="followingStatus === 'pending'">Загружаем публикации…</p>
    <div v-else-if="followingError"><p>Лента пока недоступна.</p><button class="v4-button" @click="loadFollowing()">Повторить</button></div>
    <template v-else-if="!following?.people.length">
      <p class="v4-muted">Подпишись на авторов, чьи проекты, идеи и мероприятия хочешь видеть здесь.</p>
      <NuxtLink to="/friends" class="v4-link">Найти людей</NuxtLink>
    </template>
    <template v-else>
      <div class="v4-inline"><NuxtLink v-for="person in following.people" :key="person.id" :to="'/profile/' + person.id" class="v4-button">{{ person.name }}</NuxtLink></div>
      <p v-if="!following.items.length" class="v4-muted">У авторов пока нет публикаций.</p>
      <NuxtLink v-for="item in following.items" :key="item.catalog + item.id" :to="item.path" class="following-post">
        <span class="v4-muted">{{ campusLabels[item.catalog] }} · {{item.author}} · {{entryDate(item.createdAt)}}</span>
        <strong>{{ item.title }}</strong>
        <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" />
      </NuxtLink>
    </template>
  </section>
  <template v-else>
  <p v-if="error" class="v4-panel v4-error" role="alert">Не удалось загрузить кампус. <button class="v4-button" @click="refresh()">Повторить</button></p><p v-if="message" class="v4-error" role="status">{{message}}</p>
  <section class="v6-intro"><div class="v11-intro-copy" data-campus-light><p class="v6-intro-campus"><span class="v6-live-dot"></span>{{city||'IThub Socialnet'}}</p><h2>Здесь начинается<br>твоя история в IT.</h2><p>IThub — колледж информационных технологий и цифрового дизайна. Находи события, друзей и команды для совместных проектов.</p><a href="https://ithub.ru/obrazovanie/" target="_blank" rel="noopener noreferrer">О колледже <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></a></div><div class="v6-intro-photo"><img src="/images/campus-v4/3184325.jpg" alt="Совместная работа над проектом"><small>Тематическая иллюстрация · Pexels</small></div><div class="v6-intro-stats"><NuxtLink to="/events"><strong>{{data.totals.events}}</strong><span>Ближайшие события</span></NuxtLink><NuxtLink to="/projects?tab=open"><strong>{{data.totals.teams}}</strong><span>Открытый набор</span></NuxtLink><NuxtLink to="/friends"><strong>{{friends.length}}</strong><span>Твои друзья</span></NuxtLink></div></section>
  <div class="v6-life-grid">
    <CampusLifeSlider :events="data.events" :pending="status==='pending'" :failed="!!error"/>
    <section class="v6-friends"><header><h2>Мои друзья</h2><NuxtLink to="/friends" class="v4-link" aria-label="Все друзья"><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
      <p v-if="status==='pending'" class="v4-muted">Загружаем друзей…</p>
      <template v-else-if="friends.length"><div v-for="person in friends.slice(0,4)" :key="person.id" class="v6-friend-row"><NuxtLink :to="'/profile/'+person.id"><span class="v5-person-avatar"><CampusAvatar :name="person.name" :avatar="person.avatar"/></span><span><strong>{{person.name}}</strong><small>{{person.program||person.city}}</small></span></NuxtLink><button class="v6-icon-button" :disabled="busy" :aria-label="'Написать '+person.name" @click="writeTo(person.id)"><SvgIcon icon="icon-chat"/></button></div><NuxtLink to="/friends" class="v4-button">Все друзья</NuxtLink></template>
      <template v-else><div class="v6-friend-art" aria-hidden="true"><img src="/images/campus-v4/3184292.jpg" alt=""><span><SvgIcon icon="icon-users"/></span></div><h3>Твоя компания начинается здесь</h3><p>Найди знакомых, с которыми интересно учиться и создавать.</p><NuxtLink :to="account?'/friends':'/auth?next=/friends'" class="v4-button primary">Найти знакомых <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></template>
    </section>
  </div>
  <CampusProjectLeaders :items="data.ranking" :pending="status==='pending'" :failed="!!error" home/>
  <div class="v6-paired">
    <section class="v6-events"><header class="v6-section-head"><div><h2>Скоро в кампусе</h2><p>Ближайшие мероприятия</p></div><NuxtLink to="/events" class="v4-link">Вся афиша <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
      <template v-if="upcoming.length"><NuxtLink v-for="event in upcoming" :key="event.id" class="v6-event-row" :to="campusPath('events',event.id)"><span class="v6-date">{{entryDate(event.startsAt)||event.date||'Скоро'}}</span><div><strong>{{event.title}}</strong><small>{{[event.time,event.place,event.city].filter(Boolean).join(' · ')}}</small><span v-if="data.activity.some(a=>a.catalog==='events'&&a.id===event.id&&a.action==='register')" class="v4-badge">Ты записан</span></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></template>
      <div v-else class="v6-empty-event"><SvgIcon icon="icon-calendar"/><div><h3>Афиша пока свободна</h3><p>События появятся здесь после публикации.</p><NuxtLink to="/events?view=calendar" class="v4-link">Открыть календарь <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></div>
    </section>
    <section class="v6-recommend"><header class="v6-section-head"><div><h2>Возможно, вы знакомы</h2><p>Студенты выбранного кампуса</p></div><NuxtLink to="/friends" class="v4-link">Все <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
      <div v-if="recommendations.length" class="v6-recommend-list"><article v-for="person in recommendations" :key="person.id"><NuxtLink :to="'/profile/'+person.id"><span class="v5-person-avatar"><CampusAvatar :name="person.name" :avatar="person.avatar"/></span><strong>{{person.name}}</strong></NuxtLink><small>{{person.reason||person.city}}</small><div class="v4-inline"><button class="v4-button" :disabled="busy" @click="requestFriend(person.id)">Добавить</button><button class="v6-icon-button" :disabled="busy" :aria-label="'Написать '+person.name" @click="writeTo(person.id)"><SvgIcon icon="icon-chat"/></button></div></article></div>
      <div v-else class="v6-recommend-empty"><div class="v6-avatar-stack" aria-hidden="true"><span><SvgIcon icon="icon-profile"/></span><span><SvgIcon icon="icon-users"/></span><span><SvgIcon icon="icon-profile"/></span></div><p>{{account?'В этом кампусе пока нет новых рекомендаций.':'Войди, чтобы получать рекомендации по навыкам и интересам.'}}</p><NuxtLink :to="account?'/friends':'/auth?next=/friends'" class="v4-link">Найти студентов <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div>
    </section>
  </div>
  <div class="v6-paired v6-discussion-teams">
    <section class="v6-discussions"><header class="v6-section-head"><div><h2>Сейчас обсуждают</h2><p>Идеи и мнения студентов</p></div><NuxtLink to="/ideas" class="v4-link">Все идеи <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
      <article v-for="idea in data.discussions" :key="idea.id" class="v6-discussion-row"><NuxtLink v-if="idea.owner" :to="'/profile/'+idea.owner" :aria-label="idea.author||'Профиль автора'" class="v5-person-avatar"><CampusAvatar :name="idea.author||idea.title" :avatar="idea.authorAvatar"/></NuxtLink><span v-else class="v5-person-avatar">{{idea.title.slice(0,1)}}</span><NuxtLink :to="campusPath('initiatives',idea.id)"><small>{{idea.category}} · {{idea.comments}} комм.</small><h3>{{idea.title}}</h3><p>{{idea.latest||idea.description}}</p></NuxtLink><NuxtLink :to="campusPath('initiatives',idea.id)" aria-label="Открыть тему"><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></article>
      <div v-if="!data.discussions.length" class="v6-discussion-empty"><SvgIcon icon="icon-idea"/><h3>Есть идея для колледжа?</h3><p>Расскажи о ней. Здесь появятся обсуждения студенческих инициатив.</p><NuxtLink to="/ideas" class="v4-button">Предложить идею</NuxtLink></div>
    </section>
    <section class="v6-teams"><header class="v6-section-head"><div><h2>Ищут в команду</h2><p>Открытые роли в проектах</p></div><NuxtLink to="/projects?tab=open" class="v4-link">Все роли <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
      <NuxtLink v-for="team in data.teams" :key="team.id" :to="campusPath('projects',team.id)" class="v6-team-row"><span class="v6-team-letter">{{team.title.slice(0,2)}}</span><div><strong>{{team.openRole}}</strong><p>{{team.title}}</p><div class="v4-inline"><span v-for="tag in team.tags.slice(0,3)" :key="tag" class="v4-badge">{{tag}}</span></div></div><SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink>
      <div v-if="!data.teams.length" class="v6-team-empty"><img src="/images/campus-v4/196644.jpg" alt="" loading="lazy"><div><h3>Собери свою команду</h3><p>Открытые роли появятся после публикации проектов.</p><NuxtLink to="/projects?tab=open" class="v4-button">Команды <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></div>
    </section>
  </div>
  <section class="v6-communities"><header class="v6-section-head"><div><h2>Сообщества для тебя</h2><p>Объединяйся по интересам</p></div><NuxtLink to="/communities" class="v4-link">Все сообщества <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
    <div v-if="data.communities.length" class="v6-community-grid"><article v-for="community in data.communities.slice(0,4)" :key="community.slug" :class="'v6-community v6-community--'+community.accent"><NuxtLink :to="'/communities?topic='+community.slug"><SvgIcon :icon="community.icon"/><h3>{{community.title}}</h3><p>{{community.summary}}</p></NuxtLink><div><small>{{community.members}} участ. · Темы: {{community.topics.length}}</small><NuxtLink v-if="community.joined" :to="communityChatRoute(community.slug, city)" class="v4-button">Открыть чат</NuxtLink><button v-else class="v4-button" :disabled="busy" @click="membership(community.slug, false)">Вступить</button></div></article></div><p v-else class="v4-muted">Сообщества появятся здесь после публикации.</p>
  </section>
  <section class="v6-news"><header class="v6-section-head"><div><h2>Что нового в IThub</h2><p>Последние обновления кампуса</p></div><NuxtLink to="/projects" class="v4-link">Исследовать <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></header>
    <div v-if="data.news.length" class="v6-news-grid"><article v-for="entry in data.news" :key="entry.catalog+entry.item.id"><small>{{campusLabels[entry.catalog]}} · {{entryDate(entry.item.createdAt)}}</small><h3><NuxtLink v-if="entry.catalog!=='announcements'" :to="campusPath(entry.catalog,entry.item.id)">{{entry.item.title}} <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><span v-else>{{entry.item.title}}</span></h3><p>{{entry.item.description}}</p></article></div>
    <div v-else class="v6-news-empty"><img src="/images/campus-v4/3184432.jpg" alt="" loading="lazy"><div><h3>Всё начинается с первого шага</h3><p>Создай проект или предложи идею — новые записи будут появляться здесь.</p><NuxtLink to="/ideas" class="v4-link">Идеи студентов <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink></div></div>
  </section>
  </template>
 </div>
</template>

<style scoped>
.feed-switch { align-self: start; }
.following-post { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:4px 12px; padding-block:14px; border-top:1px solid var(--v4-line); overflow-wrap:anywhere; }
.following-post > span { grid-column:1/-1; }
.following-post > strong { font-size:17px; }
</style>
