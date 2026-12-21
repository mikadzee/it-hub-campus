<script setup lang="ts">
import type { CampusNotification } from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
defineProps<{ alerts: CampusNotification[]; unread: number; chatUnread: number }>();
const menu = ref<HTMLDetailsElement>();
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
</script>
<template>
  <details ref="menu" class="v4-account-menu v4-alert-menu">
    <summary class="v4-button" :aria-label="'Уведомления. Непрочитанных: ' + (unread + chatUnread)"><SvgIcon icon="icon-bell" /><b v-if="unread + chatUnread">{{ unread + chatUnread > 99 ? '99+' : unread + chatUnread }}</b></summary>
    <div>
      <strong>Уведомления</strong>
      <NuxtLink v-if="chatUnread" to="/chats" class="v8-alert-chat" @click="menu && (menu.open = false)"><SvgIcon icon="icon-chat"/><span>Непрочитанные сообщения</span><b>{{chatUnread}}</b></NuxtLink>
      <p v-if="!alerts.length && !chatUnread" class="v4-muted">Нет новых уведомлений.</p>
      <div v-if="alerts.length" class="v4-stack v4-alert-list">
        <NuxtLink v-for="alert in alerts" :key="alert.id" :to="alert.path" :class="{ 'v4-link': !alert.readAt }" @click="open(alert)"><span v-if="alert.actorName" class="notification-author"><CampusAvatar :name="alert.actorName" :avatar="alert.actorAvatar" /></span><span>{{ alert.title }}</span></NuxtLink>
      </div>
      <button v-if="unread" class="v4-button" type="button" :disabled="marking" @click="readAll">Отметить все прочитанными</button>
      <p v-if="error" class="v4-error" role="alert">Не удалось обновить уведомления.</p>
    </div>
  </details>
</template>

<style scoped>
.v4-alert-list a { display:flex; align-items:center; gap:7px; }
.notification-author { width:27px; height:27px; flex:none; border-radius:50%; overflow:hidden; }
</style>
