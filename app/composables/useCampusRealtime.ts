import type { Ref } from 'vue';
import { enableNotificationAudio, playNotificationSound } from './previewNotificationSound';
import type { CampusNotification } from '#shared/opportunities';

interface LiveState {
  alertVersion: string;
  latestAlert: number;
  chatVersion: string;
  chatUnread: number;
  latestIncoming: number;
  latestReceived: number;
  incomingChat: number;
}

export const useChatSignal = () => useState('campus-chat-signal', () => 0);
export const useChatUnread = () => useState('campus-chat-unread', () => 0);

export function useCampusRealtime(accountId: Ref<number | undefined>, alerts: Ref<CampusNotification[]>, preferences: Readonly<Ref<{ sound: boolean; chat: boolean }>>) {
  const route = useRoute();
  const chatSignal = useChatSignal();
  const chatUnread = useChatUnread();
  const toast = ref<{ title: string; path: string; kind: 'chat' | 'alert' }>();
  let stream: EventSource | undefined;
  let previous: LiveState | undefined;
  let generation = 0;
  let fallback: ReturnType<typeof setInterval> | undefined;
  let dismissTimer: ReturnType<typeof setTimeout> | undefined;
  let fallbackBusy = false;
  let connected = false;
  let received = 0;
  function dismiss() {
    clearTimeout(dismissTimer);
    toast.value = undefined;
  }
  function show(title: string, path: string, kind: 'chat' | 'alert') {
    dismiss();
    toast.value = { title, path, kind };
    dismissTimer = setTimeout(dismiss, 6500);
    if (preferences.value.sound) void playNotificationSound();
  }
  async function consume(state: LiveState, version: number) {
    if (version !== generation) return;
    const prior = previous;
    previous = state;
    chatUnread.value = state.chatUnread;
    if (!prior || prior.chatVersion !== state.chatVersion) {
      chatSignal.value++;
      if (preferences.value.chat && prior && state.latestIncoming > (prior.latestReceived ?? prior.latestIncoming) && state.chatUnread > 0 &&
          !(route.path === '/chats' && Number(route.query.id) === state.incomingChat && !document.hidden)) {
        show('Новое сообщение', '/chats?id=' + state.incomingChat, 'chat');
      }
    }
    if (!prior || prior.alertVersion !== state.alertVersion) {
      await refreshNuxtData('campus-alerts');
      if (version !== generation) return;
      if (prior && state.latestAlert > prior.latestAlert) {
        const alert = (alerts.value ?? []).find(item => item.id === state.latestAlert && !item.readAt);
        if (alert) {
          const query = alert.path.startsWith('/chats?community=') ? new URLSearchParams(alert.path.split('?')[1]) : null;
          const roomOpen = query && route.path === '/chats' && route.query.community === query.get('community')
            && (route.query.city || '') === (query.get('city') || '') && !document.hidden;
          if (!roomOpen) show(alert.title, alert.path, 'alert');
          if (/^\/(projects|events|ideas)\//.test(alert.path)) void refreshNuxtData('campus-following-feed');
          if (alert.path === '/events' || alert.path === '/settings') void refreshNuxtData('campus-account');
          if (alert.path === '/friends') void refreshNuxtData(['campus-home', 'campus-friends', 'friends-directory']);
        }
      }
    }
  }
  async function recover() {
    if (!accountId.value || fallbackBusy) return;
    const version = generation;
    const revision = received;
    fallbackBusy = true;
    try { const state = await $fetch<LiveState>('/api/campus/live-state'); if (revision === received) await consume(state, version); }
    catch { /* The next reconnect or visibility change retries. */ }
    finally { fallbackBusy = false; }
  }
  function stop() {
    generation++;
    stream?.close();
    stream = undefined;
    clearInterval(fallback);
    previous = undefined;
    connected = false;
    chatUnread.value = 0;
    dismiss();
  }
  function start() {
    stop();
    if (!accountId.value) return;
    const version = generation;
    stream = new EventSource('/api/chats/live');
    stream.addEventListener('open', () => { if (version === generation) connected = true; });
    stream.addEventListener('error', () => { if (version === generation) { connected = false; void recover(); } });
    stream.addEventListener('changed', (event: MessageEvent<string>) => {
      if (version !== generation) return;
      received++;
      try { void consume(JSON.parse(event.data), version).catch(() => { if (version === generation) void recover(); }); } catch { void recover(); }
    });
    fallback = setInterval(() => { if (!connected) void recover(); }, 4000);
    void recover();
  }
  function visible() { if (!document.hidden) void recover(); }
  let unwatch: (() => void) | undefined;
  onMounted(() => {
    unwatch = watch(accountId, start, { immediate: true });
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('pointerdown', enableNotificationAudio, { passive: true });
    window.addEventListener('keydown', enableNotificationAudio);
  });
  onBeforeUnmount(() => {
    unwatch?.();
    document.removeEventListener('visibilitychange', visible);
    window.removeEventListener('pointerdown', enableNotificationAudio);
    window.removeEventListener('keydown', enableNotificationAudio);
    stop();
  });
  return { chatUnread, toast, dismiss };
}
