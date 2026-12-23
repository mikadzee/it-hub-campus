<script setup lang="ts">
import { canModerate } from '#shared/campus-roles';
import { pages } from '~/constants/navigation';
import SvgIcon from '~/components/shared/SvgIcon.vue';
import ImmersiveLiquidNavigation from '~/components/immersive/LiquidNavigation.vue';
import CampusAtmosphere from '~/components/immersive/CampusAtmosphere.vue';

const shell = ref<HTMLElement>();
useCampusPointer(shell);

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
  { path: '/communities', name: 'Сообщества', icon: 'icon-users' },
  ...(account.value ? [
    { path: '/friends', name: 'Люди', icon: 'icon-users' },
    { path: '/chats', name: 'Сообщения', icon: 'icon-chat' },
    { path: '/profile', name: 'Мой профиль', icon: 'icon-profile' },
    { path: '/settings', name: 'Настройки', icon: 'icon-settings' },
  ] : []),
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
const activeRailIndex = computed(() => railLinks.value.findIndex(link => link.path === parent.value));
const sectionNames: Record<string, string> = { '/profile': 'Мой профиль', '/settings': 'Настройки', '/admin': 'Модерация', '/friends': 'Друзья', '/chats': 'Сообщения', '/communities': 'Сообщества' };
const section = computed(() => route.path.startsWith('/profile/') || route.path.startsWith('/students/') ? 'Профиль студента' : pages.find(page => page.path === parent.value)?.name || sectionNames[parent.value] || 'IThub Socialnet');
</script>

<template>
  <div ref="shell" class="v4-shell immersive-shell" :class="{ 'sidebar-collapsed': collapsed, 'chat-layout': route.path === '/chats', 'immersive-home-shell': route.path === '/' }">
    <CampusAtmosphere />
    <aside class="v4-sidebar campus-rail">
      <button type="button" class="rail-control rail-brand" :aria-label="collapsed ? 'Развернуть меню' : 'Свернуть меню'"
        :aria-expanded="!collapsed" aria-controls="campus-rail-links"
        @click="toggleRail" @mouseenter="showHint($event, 'Развернуть меню')" @mouseleave="hideHint"
        @focus="showHint($event, 'Развернуть меню')" @blur="hideHint">
        <span class="rail-icon rail-logo" aria-hidden="true"><img src="/images/logos/socialnet-icon.svg" alt=""></span><strong>IThub Socialnet</strong>
      </button>
      <nav id="campus-rail-links" aria-label="Разделы Socialnet" @scroll.passive="hideHint" :style="{'--active-rail': activeRailIndex}">
        <span class="rail-active-indicator" :class="{'rail-active-hidden':activeRailIndex<0}" aria-hidden="true"></span>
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
      <CampusNotificationPanel v-if="account" class="rail-notifications" :alerts="alerts" :unread="unread" :chat-unread="chatUnread" />
      <NuxtLink v-if="!account" to="/auth" class="rail-control rail-login"><span class="rail-icon"><SvgIcon icon="icon-profile" aria-hidden="true" /></span><span class="rail-label">Войти</span></NuxtLink>
    </aside>
    <Teleport to="body"><Transition name="rail-tip">
      <span v-if="tooltip" class="campus-rail-tooltip" aria-hidden="true" :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }">{{ tooltip.label }}</span>
    </Transition></Teleport>
    <div class="v4-workspace">
      <main class="v4-content" data-campus-motion-root>
        <slot />
      </main>
    </div>
    <ImmersiveLiquidNavigation :links="railLinks" :chat-unread="chatUnread" :authenticated="!!account" :alerts="alerts" :unread="unread" @open-campus="campusPicker?.open()" />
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
  .v4-shell.sidebar-collapsed { grid-template-columns: 90px minmax(0, 1fr); }
  .campus-rail {
    position: sticky;
    top: 12px;
    align-self: start;
    z-index: 6;
    height: calc(100dvh - 24px);
    min-height: 0;
    max-height: calc(100dvh - 24px);
    margin: 12px 0 12px 12px;
    padding: 12px;
    gap: 12px;
    --rail-row: 46px;
    --rail-gap: 8px;
    --rail-inset: 3px;
    overflow: hidden;
    border-radius: 32px;
    border: 1px solid #fff9;
    color: #d7c7e4;
    background: #18111f;
    border-color: #493253;
    box-shadow: inset 0 1px 0 #ffffff0f, 0 13px 25px -14px #11091b80;
  }
  .campus-rail nav { position:relative;grid-auto-rows:var(--rail-row);grid-template-columns:minmax(0,1fr);width:100%;min-width:0;min-height: 0; overflow-x:hidden;overflow-y: auto; scrollbar-width: none; gap: var(--rail-gap); }
  .campus-rail > .rail-brand, .campus-rail > .rail-campus, .campus-rail > .rail-login { flex: 0 0 auto; }
  .campus-rail nav { flex: 1 1 auto; }
  .campus-rail nav .rail-control, .campus-rail .rail-control {
    display: flex; align-items: center; justify-content: flex-start;
    width: 100%; min-width:0; overflow:hidden; gap: 12px; min-height: var(--rail-row); padding: 0 0 0 var(--rail-inset);
    border: 0; border-radius: 22px; background: transparent; color: inherit;
    text-align: start; white-space: nowrap; cursor: pointer;
  }
  .campus-rail nav .rail-control:is(:hover, .is-active, .is-exact-active) {
    background: transparent;
    color: inherit;
  }
  .rail-active-indicator { position:absolute;top:0;left:var(--rail-inset);width:var(--rail-row);height:var(--rail-row);border-radius:50%;background:#d6adff;transform:translateY(calc(var(--active-rail) * (var(--rail-row) + var(--rail-gap))));transition:transform .42s cubic-bezier(.2,1.35,.35,1),opacity .2s;pointer-events:none; }
  .rail-active-hidden{opacity:0;}
  .rail-control{position:relative;}
  .rail-icon { position:relative; flex:none; width: var(--rail-row); height: var(--rail-row); display:grid; place-items:center; border-radius: 50%; transition: background .16s, color .16s; }
  .rail-icon svg { width:22px; height:22px; }
  .rail-logo { background: transparent; }
  .rail-logo img { width: 100%; height: 100%; }
  .campus-rail .rail-control:is(:hover, :focus-visible) .rail-icon { background:#ffffff16; color:#f0d5ff; }
  .campus-rail nav .rail-control[aria-current] .rail-icon { color:#281238; background:transparent; box-shadow:none; }
  .rail-counter { position:absolute; top:-1px; right:-3px; min-width:17px; border-radius:12px; padding:2px 3px; text-align:center; font-size:9px; color:#fff; background:var(--v4-primary); }
  .rail-label, .rail-brand strong { opacity:1; transform:translateX(0); transition: opacity .16s, transform .2s; transition-delay: calc(45ms + var(--rail-index, 0) * 11ms); font-size: 13px; font-weight: 680; }
  .sidebar-collapsed .rail-control .rail-label, .sidebar-collapsed .rail-brand strong { display:block; opacity:0; transform:translateX(-5px); transition-delay:0ms; }
  .sidebar-collapsed .campus-rail nav .rail-control span.rail-icon { display:grid; }
  .sidebar-collapsed .campus-rail nav .rail-control { justify-content:flex-start; }
  .rail-campus { margin-top:auto; border-top: 1px solid #ffffff14 !important; }
  .rail-login { color:#29113e!important;background:#d3adfc!important;border-radius:22px!important;font-weight:800!important; }
  .rail-login .rail-icon { color:inherit!important; }
  .rail-notifications { flex:0 0 auto;align-self:stretch; }
  .rail-notifications :deep(summary) { display:flex;justify-content:flex-start;align-items:center;gap:12px;width:100%;min-height:var(--rail-row);padding:0 0 0 var(--rail-inset);border:0;border-radius:22px;background:transparent;color:inherit; }
  .rail-notifications :deep(summary:hover) { background:#ffffff16; }
  .rail-notifications :deep(summary)::after { content:'Уведомления';font-size:13px;font-weight:680; }
  .rail-notifications :deep(summary .icon) { width:22px;height:22px; }
  .sidebar-collapsed .rail-notifications :deep(summary)::after { display:none; }
  .rail-notifications :deep(details > div) { position:fixed;left:100px;bottom:18px;top:auto;right:auto; }
  .sidebar-collapsed .rail-notifications :deep(details > div) { left:100px; }
}
.campus-rail-tooltip {
  z-index: 70; position:fixed; translate: 0 -50%; pointer-events:none; padding: 8px 11px;
  color:#fff; background:#302139; border-radius:9px; box-shadow:0 6px 16px #21162b37; font-size:12px;
}
.rail-tip-enter-active, .rail-tip-leave-active { transition:opacity .15s, transform .15s; }
.rail-tip-enter-from, .rail-tip-leave-to { opacity:0; transform:translateX(-4px); }
@media (prefers-reduced-motion: reduce) {
  .rail-active-indicator, .v4-shell, .rail-label, .rail-brand strong, .rail-icon, .rail-tip-enter-active, .rail-tip-leave-active { transition:none; }
}

.immersive-shell { --v4-bg:#0c0a10;--v4-panel:#201827;--v4-ink:#f7f3fa;--v4-muted:#b6aebe;--v4-line:#ffffff19;--v4-primary:#9340c7;--v4-soft:#352044;background:#0c0a10;color-scheme:dark; }
.immersive-shell .v4-top { background:#100c1680;border-color:transparent; color:#f4eaf8; }
.immersive-shell .campus-rail { background:#18111fc4; border-color:#c49be833; backdrop-filter:blur(16px); }
.immersive-home-shell .v4-content { max-width:none;width:100%;padding:0 0 40px; }
.immersive-shell .v4-top :deep(.v4-button),.immersive-shell .v4-top :deep(.v6-icon-button) { background:#211629;color:#e2c6fa;border-color:#ffffff1a; }
.immersive-shell .v4-top :deep(.v4-button.primary) { color:#29113e;background:#d3adfc; }
.immersive-shell .v4-top :deep(.v4-account-menu > div) { background:#211629;border-color:#ffffff20;color:#f4eaf8; }
@media(max-width:840px) { .immersive-home-shell .v4-content { padding:0 0 calc(105px + env(safe-area-inset-bottom)); }.immersive-shell .v4-top{padding-inline:16px;} }
</style>
