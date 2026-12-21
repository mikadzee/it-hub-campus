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
const { chatUnread, toast, dismiss } = useCampusRealtime(computed(() => account.value?.id), alerts,
  computed(() => ({ sound: account.value?.notificationSound !== false, chat: account.value?.chatAlerts !== false })));
const collapsed = ref(true);
const railLinks = computed(() => [
  ...pages,
  { path: '/friends', name: 'Люди', icon: 'icon-users' },
  { path: '/chats', name: 'Сообщения', icon: 'icon-chat' },
  { path: '/communities', name: 'Сообщества', icon: 'icon-users' },
  { path: '/profile', name: 'Мой профиль', icon: 'icon-profile' },
  { path: '/settings', name: 'Настройки', icon: 'icon-settings' },
  ...(canModerate(account.value?.role) ? [{ path: '/admin', name: 'Модерация', icon: 'icon-shield' }] : []),
]);
const tooltip = ref<{label:string; x:number; y:number}>();
function showHint(event: Event, label: string) {
  if (!collapsed.value) return;
  const element = event.currentTarget as HTMLElement;
  const box = element.getBoundingClientRect();
  const icon = element.querySelector<HTMLElement>('.rail-icon')?.getBoundingClientRect() ?? box;
  tooltip.value = { label, x: icon.right + 10, y: box.top + box.height / 2 };
}
function hideHint() { tooltip.value = undefined; }
function toggleRail() { hideHint(); collapsed.value = !collapsed.value; }
watch(() => route.fullPath, () => { hideHint(); collapsed.value = true; });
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
    <aside class="v4-sidebar campus-rail">
      <button type="button" class="rail-control rail-brand" :aria-label="collapsed ? 'Развернуть меню' : 'Свернуть меню'"
        :aria-expanded="!collapsed" aria-controls="campus-rail-links"
        @click="toggleRail" @mouseenter="showHint($event, 'Развернуть меню')" @mouseleave="hideHint"
        @focus="showHint($event, 'Развернуть меню')" @blur="hideHint">
        <span class="rail-icon rail-logo" aria-hidden="true">it</span><strong>IThub Socialnet</strong>
      </button>
      <nav id="campus-rail-links" aria-label="Разделы Socialnet" @scroll.passive="hideHint">
        <NuxtLink v-for="(link, index) in railLinks" :key="link.path" :to="link.path" class="rail-control"
          :aria-label="link.name" :aria-current="parent === link.path ? (route.path === link.path ? 'page' : 'location') : undefined"
          :style="{ '--rail-index': index }" @mouseenter="showHint($event, link.name)" @mouseleave="hideHint"
          @focus="showHint($event, link.name)" @blur="hideHint" @click="collapsed = true; hideHint()">
          <span class="rail-icon"><CampusGlyph v-if="link.path === '/admin'" name="shield" /><SvgIcon v-else :icon="link.icon" aria-hidden="true" />
            <b v-if="link.path === '/chats' && chatUnread" class="rail-counter">{{ chatUnread > 99 ? '99+' : chatUnread }}</b>
          </span><span class="rail-label">{{ link.name }}</span>
        </NuxtLink>
      </nav>
      <button type="button" class="rail-control rail-campus" aria-label="Сменить кампус"
        @click="campusPicker?.open(); hideHint()" @mouseenter="showHint($event, 'Сменить кампус')" @mouseleave="hideHint"
        @focus="showHint($event, 'Сменить кампус')" @blur="hideHint">
        <span class="rail-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/></svg></span>
        <span class="rail-label">{{ campus || 'Все кампусы' }}</span>
      </button>
    </aside>
    <Teleport to="body"><Transition name="rail-tip">
      <span v-if="tooltip" class="campus-rail-tooltip" aria-hidden="true" :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }">{{ tooltip.label }}</span>
    </Transition></Teleport>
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

<style scoped>
@media (min-width:841px) {
  .v4-shell {
    grid-template-columns: 220px minmax(0, 1fr);
    transition: grid-template-columns .29s cubic-bezier(.22,.75,.22,1);
  }
  .v4-shell.sidebar-collapsed { grid-template-columns: 78px minmax(0, 1fr); }
  .campus-rail {
    top: 10px;
    z-index: 6;
    height: auto;
    max-height: calc(100dvh - 20px);
    margin: 10px 0 10px 10px;
    padding: 7px;
    gap: 7px;
    overflow: hidden;
    border-radius: 32px;
    border: 1px solid #fff9;
    color: #30283f;
    background: #f0edf7;
    box-shadow: inset 0 1px 0 #ffffffbf, 0 13px 25px -14px #51425c40;
  }
  .campus-rail nav { min-height: 0; overflow-y: auto; scrollbar-width: none; gap: 3px; }
  .campus-rail nav .rail-control, .campus-rail .rail-control {
    display: flex; align-items: center; justify-content: flex-start;
    width: 100%; gap: 9px; min-height: 42px; padding: 1px 0 1px 5px;
    border: 0; border-radius: 22px; background: transparent; color: inherit;
    text-align: start; white-space: nowrap; cursor: pointer;
  }
  .campus-rail nav .rail-control:is(:hover, .is-active, .is-exact-active) {
    background: transparent;
    color: inherit;
  }
  .rail-icon { position:relative; flex:none; width: 42px; height: 40px; display:grid; place-items:center; border-radius: 50%; transition: background .16s, color .16s; }
  .rail-icon svg { width:20px; height:20px; }
  .rail-logo { background: #ab00ea; color:#fff; font-size:17px; font-weight:850; letter-spacing:-.05em; }
  .campus-rail .rail-control:is(:hover, :focus-visible) .rail-icon { background:#fff; color:var(--v4-primary); }
  .campus-rail nav .rail-control[aria-current] .rail-icon { color:var(--v4-primary); background:#fff; box-shadow: 0 3px 10px #51425c1c; }
  .rail-counter { position:absolute; top:-1px; right:-3px; min-width:17px; border-radius:12px; padding:2px 3px; text-align:center; font-size:9px; color:#fff; background:var(--v4-primary); }
  .rail-label, .rail-brand strong { opacity:1; transform:translateX(0); transition: opacity .16s, transform .2s; transition-delay: calc(45ms + var(--rail-index, 0) * 11ms); font-size: 13px; font-weight: 680; }
  .sidebar-collapsed .rail-control .rail-label, .sidebar-collapsed .rail-brand strong { display:block; opacity:0; transform:translateX(-5px); transition-delay:0ms; }
  .sidebar-collapsed .campus-rail nav .rail-control span.rail-icon { display:grid; }
  .sidebar-collapsed .campus-rail nav .rail-control { justify-content:flex-start; }
  .rail-campus { border-top: 1px solid #dcd5e6 !important; }
}
.campus-rail-tooltip {
  z-index: 70; position:fixed; translate: 0 -50%; pointer-events:none; padding: 8px 11px;
  color:#fff; background:#302139; border-radius:9px; box-shadow:0 6px 16px #21162b37; font-size:12px;
}
.rail-tip-enter-active, .rail-tip-leave-active { transition:opacity .15s, transform .15s; }
.rail-tip-enter-from, .rail-tip-leave-to { opacity:0; transform:translateX(-4px); }
@media (prefers-reduced-motion: reduce) {
  .v4-shell, .rail-label, .rail-brand strong, .rail-icon, .rail-tip-enter-active, .rail-tip-leave-active { transition:none; }
}
</style>
