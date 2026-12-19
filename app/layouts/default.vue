<script setup lang="ts">
import { canModerate } from '#shared/campus-roles';
import { pages } from '~/constants/navigation';
import SvgIcon from '~/components/shared/SvgIcon.vue';

const route = useRoute();
const { data } = await useCampusAccount();
const account = computed(() => data.value?.account);
const { data: alertData } = await useCampusAlerts();
const alerts = computed(() => alertData.value ?? []);
const unread = computed(() => alerts.value.filter(alert => !alert.readAt).length);
const { chatUnread, toast, dismiss } = useCampusRealtime(computed(() => account.value?.id), alerts);
type QuickChat = {id:number;peer:string;peerId:number;peerAvatar?:string;createdAt?:string;unread:number};
const { data: contactChats, refresh: refreshContacts, clear: clearContacts } = await useFetch<QuickChat[]>('/api/chats', {key:'campus-quick-contacts',immediate:!!account.value,default:()=>[]});
const contacts = computed(() => (contactChats.value ?? []).filter(chat=>chat.createdAt).sort((a,b)=>Number(b.unread>0)-Number(a.unread>0)||String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,4));
const chatSignal = useChatSignal();
watch(chatSignal, () => {if(account.value) void refreshContacts();});
watch(() => account.value?.id, id => { if(id) void refreshContacts(); else clearContacts(); });
const collapsed = ref(false);
const campusCookie = useCookie<string | undefined>('ithub-view-campus');
const campus = useState('selected-campus', () => typeof account.value?.viewCampus === 'string' ? account.value.viewCampus : campusCookie.value !== undefined ? campusCookie.value : account.value?.city || '');
const campusPicker = ref<InstanceType<typeof import('~/components/CampusPicker.vue').default>>();
const { data: locations } = await useFetch<Record<string, Record<string, string[]>>>('/api/locations', { default: () => ({}) });

const parent = computed(() => '/' + (route.path.split('/')[1] || ''));
const sectionNames: Record<string, string> = { '/profile': 'Мой профиль', '/settings': 'Настройки', '/admin': 'Модерация', '/friends': 'Друзья', '/chats': 'Сообщения', '/communities': 'Сообщества' };
const section = computed(() => route.path.startsWith('/profile/') || route.path.startsWith('/students/') ? 'Профиль студента' : pages.find(page => page.path === parent.value)?.name || sectionNames[parent.value] || 'IThub Socialnet');
</script>

<template>
  <div class="v4-shell" :class="{ 'sidebar-collapsed': collapsed, 'chat-layout': route.path === '/chats' }">
    <aside class="v4-sidebar">
      <NuxtLink class="v4-brand" to="/"><span>it</span><strong>IThub Socialnet</strong></NuxtLink>
      <nav aria-label="Кампус">
        <p>Кампус</p>
        <NuxtLink v-for="page in pages" :key="page.id" :to="page.path" :title="page.name">
          <SvgIcon :icon="page.icon" /><span>{{ page.name }}</span>
        </NuxtLink>
      </nav>
      <nav aria-label="Личное">
        <p>Личное</p>
        <NuxtLink to="/communities" title="Сообщества"><SvgIcon icon="icon-users" /><span>Сообщества</span></NuxtLink>
        <NuxtLink to="/profile" title="Мой профиль"><SvgIcon icon="icon-profile" /><span>Мой профиль</span></NuxtLink>
        <NuxtLink to="/friends" title="Друзья"><SvgIcon icon="icon-users" /><span>Друзья</span></NuxtLink>
        <NuxtLink to="/chats" title="Сообщения"><SvgIcon icon="icon-chat" /><span>Сообщения</span><b v-if="chatUnread" class="v8-nav-count">{{chatUnread > 99 ? '99+' : chatUnread}}</b></NuxtLink>
        <NuxtLink to="/settings" title="Настройки"><SvgIcon icon="icon-settings" /><span>Настройки</span></NuxtLink>
        <NuxtLink v-if="canModerate(account?.role)" to="/admin" title="Панель модерации"><CampusGlyph name="shield" /><span>Модерация</span></NuxtLink>
      </nav>
      <section v-if="account && contacts.length" class="v9-quick-contacts" aria-label="Быстрые контакты">
        <h3>Быстрые контакты</h3>
        <NuxtLink v-for="contact in contacts" :key="contact.id" :to="{path:'/chats',query:{id:contact.id}}" :title="contact.peer" :aria-label="'Написать '+contact.peer" :class="{selected:route.path==='/chats'&&Number(route.query.id)===contact.id}">
          <span class="v9-contact-avatar" :style="{'--avatar-hue':String(contact.peerId*47%360)}"><CampusAvatar :name="contact.peer" :avatar="contact.peerAvatar"/></span><strong>{{contact.peer}}</strong><b v-if="contact.unread" class="v8-unread-pill">{{contact.unread}}</b>
        </NuxtLink>
      </section>
      <div class="v4-sidebar-footer">
        <button type="button" class="v6-campus-trigger" title="Сменить кампус" aria-label="Сменить кампус" @click="campusPicker?.open()">
          <span v-if="!collapsed"><small>Кампус</small><strong>{{campus||'Все кампусы'}}</strong></span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/></svg>
        </button>
        <button type="button" class="v5-collapse" @click="collapsed = !collapsed" :aria-label="collapsed ? 'Развернуть меню' : 'Свернуть меню'"><span aria-hidden="true">{{ collapsed ? '»' : '«' }}</span><span v-if="!collapsed">Свернуть</span></button>
      </div>
    </aside>
    <div class="v4-workspace">
      <header class="v4-top">
        <NuxtLink class="v4-top-brand" to="/">IThub Socialnet</NuxtLink>
        <div class="v4-crumb"><NuxtLink to="/">Кампус</NuxtLink><span>/</span><strong>{{ section }}</strong></div>
        <button type="button" class="v6-mobile-campus v6-icon-button" aria-label="Сменить кампус" title="Сменить кампус" @click="campusPicker?.open()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/></svg></button>
        <NuxtLink v-if="account" class="v6-mobile-chats v6-icon-button" to="/chats" aria-label="Сообщения" title="Сообщения"><SvgIcon icon="icon-chat" /></NuxtLink>
        <CampusNotificationPanel v-if="account" class="v4-top-utility" :alerts="alerts" :unread="unread" :chat-unread="chatUnread" />
        <NuxtLink v-if="!account" to="/auth" class="v4-button primary v4-top-utility">Войти</NuxtLink>
      </header>
      <main class="v4-content" data-campus-motion-root>
        <slot />
      </main>
    </div>
    <nav class="v4-mobile-nav" aria-label="Основное меню">
      <NuxtLink v-for="item in pages" :key="item.path" :to="item.path" :aria-label="item.name"
        :aria-current="parent === item.path ? (route.path === item.path ? 'page' : 'location') : undefined">
        <SvgIcon :icon="item.icon" aria-hidden="true" />
      </NuxtLink>
      <NuxtLink to="/profile" aria-label="Профиль"
        :aria-current="parent === '/profile' ? (route.path === '/profile' ? 'page' : 'location') : undefined">
        <SvgIcon icon="icon-profile" aria-hidden="true" />
      </NuxtLink>
    </nav>
    <Transition name="v8-toast">
      <aside v-if="toast" class="v8-live-toast" role="status">
        <span class="v8-toast-icon"><SvgIcon :icon="toast.kind === 'chat' ? 'icon-chat' : 'icon-bell'"/></span>
        <NuxtLink :to="toast.path" @click="dismiss"><small>{{toast.kind === 'chat' ? 'Сообщения' : 'Уведомления'}}</small><strong>{{toast.title}}</strong></NuxtLink>
        <button type="button" aria-label="Закрыть уведомление" @click="dismiss">×</button>
      </aside>
    </Transition>
    <CampusPicker ref="campusPicker" v-model="campus" :locations="locations ?? {}" />
  </div>
</template>
