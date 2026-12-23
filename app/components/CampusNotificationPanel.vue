<script setup lang="ts">
import type { CampusNotification } from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
defineProps<{ alerts: CampusNotification[]; unread: number; chatUnread: number }>();
const menu = ref<HTMLDetailsElement>();
const anchor = ref<HTMLElement>();
const panelPosition = ref({ left: 0, top: 0 });
const marking = ref(false);
const error = ref(false);
async function readAll() {
  marking.value = true;
  error.value = false;
  try {
    await $fetch('/api/campus/notifications', { method: 'PATCH', body: { id: 'all' } });
    await refreshNuxtData('campus-alerts');
  } catch { error.value = true; }
  finally { marking.value = false; }
}
async function open(alert: CampusNotification) {
  if (menu.value) menu.value.open = false;
  if (!alert.readAt) {
    try {
      await $fetch('/api/campus/notifications', { method: 'PATCH', body: { id: alert.id } });
      await refreshNuxtData('campus-alerts');
    } catch { /* The destination remains available. */ }
  }
}
function showPanel(event: MouseEvent) {
  event.preventDefault();
  if (menu.value?.open) { menu.value.open = false; return; }
  const rect = anchor.value?.getBoundingClientRect();
  if (!rect) return;
  panelPosition.value = {
    left: Math.min(rect.right + 12, window.innerWidth - 350),
    top: Math.max(12, Math.min(rect.top, window.innerHeight - 360)),
  };
  if (menu.value) menu.value.open = true;
}
</script>
<template>
  <details ref="menu" class="v4-account-menu v4-alert-menu">
    <summary ref="anchor" class="v4-button" :aria-label="'Уведомления. Непрочитанных: ' + (unread + chatUnread)" @click="showPanel"><SvgIcon icon="icon-bell" /><b v-if="unread + chatUnread">{{ unread + chatUnread > 99 ? '99+' : unread + chatUnread }}</b></summary>
    <Teleport to="body">
    <div v-if="menu?.open" class="notification-popover" :style="{left: panelPosition.left + 'px', top: panelPosition.top + 'px'}">
      <strong>Уведомления</strong>
      <NuxtLink v-if="chatUnread" to="/chats" class="v8-alert-chat" @click="menu && (menu.open = false)"><SvgIcon icon="icon-chat"/><span>Непрочитанные сообщения</span><b>{{chatUnread}}</b></NuxtLink>
      <p v-if="!alerts.length && !chatUnread" class="v4-muted">Нет новых уведомлений.</p>
      <div v-if="alerts.length" class="v4-stack v4-alert-list">
        <NuxtLink v-for="alert in alerts" :key="alert.id" :to="alert.path" :class="{ 'v4-link': !alert.readAt }" @click="open(alert)"><span v-if="alert.actorName" class="notification-author"><CampusAvatar :name="alert.actorName" :avatar="alert.actorAvatar" /></span><span>{{ alert.title }}</span></NuxtLink>
      </div>
      <button v-if="unread" class="v4-button" type="button" :disabled="marking" @click="readAll">Отметить все прочитанными</button>
      <p v-if="error" class="v4-error" role="alert">Не удалось обновить уведомления.</p>
    </div>
    </Teleport>
  </details>
</template>

<style scoped>
.notification-popover { position:fixed; z-index:999; width:min(330px,calc(100vw - 24px)); max-height:min(70dvh,560px); overflow:auto; display:grid; gap:10px; padding:14px; border:1px solid #80579a; border-radius:14px; color:#f4eafa; background:#21172a; box-shadow:0 18px 55px #08040dbb; }
.notification-popover :deep(.v4-alert-list a), .notification-popover :deep(.v8-alert-chat) { display:flex; align-items:center; gap:8px; padding:9px 10px; border-radius:10px; background:#ffffff08; line-height:1.35; }
.notification-popover :deep(.v4-alert-list a:hover), .notification-popover :deep(.v8-alert-chat:hover) { background:#a954d42a; }
.notification-popover > strong { font-size:16px; }
.v4-alert-list a { display:flex; align-items:center; gap:7px; }
.notification-author { width:27px; height:27px; flex:none; border-radius:50%; overflow:hidden; }
</style>
