<script setup lang="ts">
import { canModerate } from '#shared/campus-roles';
import { campusAvatars, campusAvatarPath } from '#shared/campus-avatars';
import { communityChatRoute, maxPinnedChats, type CommunityConversation, type DirectConversation } from '#shared/chat-conversations';
import SvgIcon from '~/components/shared/SvgIcon.vue';

type Conversation = (DirectConversation & { kind: 'direct' } | CommunityConversation & { kind: 'community' }) & { key: string };
interface MessagePreview { kind?: 'text'|'photo'|'sticker'; id: number; body: string; authorId: number; author?: string; deleted?: boolean }
interface Message extends MessagePreview { createdAt: string; avatar?: string; moderator?: number; editedAt?: string; replyTo?: MessagePreview | null }
interface Thread { peer: string; peerId: number; peerAvatar?: string; icon?: string; blocked: boolean; accountId: number; peerRead: number; readId: number; revision: number; messages: Message[]; hasOlder: boolean }

const { data: session } = await useCampusAccount();
const account = computed(() => session.value?.account);
const route = useRoute();
const active = computed(() => Number(route.query.id) || 0);
const room = computed(() => typeof route.query.community === 'string' ? route.query.community : '');
const city = computed(() => typeof route.query.city === 'string' ? route.query.city : '');
const roomKey = (slug: string, campus: string) => 'community:' + JSON.stringify([slug, campus]);
const activeKey = computed(() => room.value ? roomKey(room.value, city.value) : active.value ? 'direct:' + active.value : '');
const threadPath = computed(() => room.value ? '/api/communities/' + encodeURIComponent(room.value) : '/api/chats/' + active.value);
const threadQuery = computed(() => room.value ? { city: city.value } : {});
const roomDetails = computed(() => ({ path: '/communities', query: { topic: room.value, city: city.value } }));
const { data: chatData, refresh: refreshDirect, status: listStatus, error: listError } = await useFetch<DirectConversation[]>('/api/chats', {
  key: 'campus-chat-list', immediate: !!account.value, default: () => [],
});
const { data: rooms, refresh: refreshRooms, status: roomStatus, error: roomError } = await useFetch<CommunityConversation[]>('/api/chats/communities', {
  key: 'campus-community-chats', immediate: !!account.value, default: () => [],
});
const chats = computed<Conversation[]>(() => [
  ...(chatData.value ?? []).map(chat => ({ ...chat, kind: 'direct' as const, key: 'direct:' + chat.id })),
  ...(rooms.value ?? []).map(chat => ({ ...chat, kind: 'community' as const, key: roomKey(chat.slug, chat.city) })),
].sort((a, b) => Number(!!b.pinnedAt) - Number(!!a.pinnedAt)
  || (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? '')
  || (b.createdAt ?? '').localeCompare(a.createdAt ?? '')));
const refreshChats = () => Promise.all([refreshDirect(), refreshRooms()]);
const conversationRoute = (chat: Conversation) => chat.kind === 'community'
  ? communityChatRoute(chat.slug, chat.city) : { path: '/chats', query: { id: chat.id } };

const signal = useChatSignal();
const chatUnread = useChatUnread();
const thread = shallowRef<Thread>();
const messages = ref<Message[]>([]);
const drafts = reactive<Record<string, string>>({});
const pendingRequests = new Map<number, { text: string; key: string }>();
const body = computed({ get: () => drafts[activeKey.value] || '', set: value => { drafts[activeKey.value] = value; } });
const photos = reactive<Record<number,string>>({});
const photo = computed(() => room.value ? '' : photos[active.value] || '');
const picker = ref(false);
const pickerTab = ref<'emoji'|'sticker'>('emoji');
const fileInput = ref<HTMLInputElement>();
const preparing = ref(false);
const lightbox = ref<HTMLDialogElement>();
const viewedPhoto = ref('');
const emojis = ['😀','😂','🥹','😍','😎','🤔','😅','😮','😭','😤','🤯','🤝','👍','👎','👏','🙌','🔥','❤️','💜','✨','🎉','💯','🚀','👀','💻','🎮','🐙','🐳','🌊','⭐','😴','🫶'];
function insertEmoji(emoji:string) {
  const start = composer.value?.selectionStart ?? inputText.value.length;
  const end = composer.value?.selectionEnd ?? start;
  const next = inputText.value.slice(0,start)+emoji+inputText.value.slice(end);
  if(next.length>2000)return;
  inputText.value=next;
  nextTick(()=>{composer.value?.focus();composer.value?.setSelectionRange(start+emoji.length,start+emoji.length);});
}
async function choosePhoto(event:Event) {
  const input=event.target as HTMLInputElement, file=input.files?.[0], id=active.value;
  input.value=''; if(!file)return;
  sendError.value='';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10_000_000){sendError.value='Выбери JPG, PNG или WebP до 10 МБ.';return;}
  preparing.value=true;
  try {
    const bitmap=await createImageBitmap(file);
    try {
      const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      let image=canvas.toDataURL('image/jpeg',.84);if(image.length>2_650_000)image=canvas.toDataURL('image/jpeg',.62);if(image.length>2_650_000)throw Error('Image too large');photos[id]=image;picker.value=false;
    }finally{bitmap.close();}
  }catch{if(active.value===id)sendError.value='Не удалось подготовить фотографию.';}finally{preparing.value=false;}
}
function showPhoto(url:string){viewedPhoto.value=url;lightbox.value?.showModal();}
const query = ref('');
const unreadOnly = ref(false);
const menu = ref<HTMLElement>();
const menuKey = ref('');
const menuOpen = ref(false);
const menuChat = computed(() => chats.value.find(chat => chat.key === menuKey.value));
const menuTrigger = shallowRef<HTMLElement>();
const preferencePending = ref(false);
const preferenceError = ref('');
const pinCount = computed(() => chats.value.filter(chat => chat.pinnedAt).length);

function closeMenu() {
  if (menu.value?.matches(':popover-open')) menu.value.hidePopover();
}
async function toggleMenu(chat: Conversation, event: MouseEvent) {
  const button = event.currentTarget as HTMLButtonElement;
  const popover = menu.value;
  if (!popover) return;
  if (menuKey.value === chat.key && popover.matches(':popover-open')) { closeMenu(); return; }
  menuKey.value = chat.key;
  menuTrigger.value = button;
  preferenceError.value = '';
  await nextTick();
  if (!popover.matches(':popover-open')) popover.showPopover();
  const bounds = button.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.innerWidth - popover.offsetWidth - 8, bounds.right - popover.offsetWidth));
  const below = bounds.bottom + 5;
  const top = below + popover.offsetHeight <= window.innerHeight - 8 ? below : Math.max(8, bounds.top - popover.offsetHeight - 5);
  Object.assign(popover.style, { left: left + 'px', top: top + 'px' });
  popover.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({ preventScroll: true });
}
async function updatePreference(change: { pinned?: boolean; muted?: boolean }) {
  const chat = menuChat.value;
  if (!chat || preferencePending.value) return;
  preferencePending.value = true;
  preferenceError.value = '';
  const target = chat.kind === 'direct' ? { kind: chat.kind, id: chat.id } : { kind: chat.kind, slug: chat.slug, city: chat.city };
  try {
    await $fetch('/api/chats/preferences', { method: 'PATCH', body: { ...target, ...change } });
    closeMenu();
    menuTrigger.value?.focus({ preventScroll: true });
    await refreshChats();
  } catch (error) {
    closeMenu();
    menuTrigger.value?.focus({ preventScroll: true });
    preferenceError.value = (error as { statusCode?: number }).statusCode === 409
      ? 'Можно закрепить до ' + maxPinnedChats + ' чатов.' : 'Не удалось сохранить настройку диалога.';
    await refreshChats();
  } finally { preferencePending.value = false; }
}
const error = ref('');
const sendError = ref('');
const loading = ref(!!activeKey.value && !!account.value);
const busy = ref(false);
const replyId = ref<number>();
const editing = ref<Message>();
const editText = ref('');
const inputText = computed({
  get: () => editing.value ? editText.value : body.value,
  set: (value: string) => { if (editing.value) editText.value = value; else body.value = value; },
});
const reply = computed(() => messages.value.find(item => item.id === replyId.value));
const messageMenu = ref<HTMLElement>();
const actionId = ref<number>();
const actionMessage = computed(() => messages.value.find(item => item.id === actionId.value && !item.deleted));
const deleteDialog = ref<HTMLDialogElement>();
const pendingDelete = ref<Message>();
const highlighted = ref<number>();
const swipeOffset = ref(0);
const swipeId = ref<number>();
let gesture: { pointer: number; x: number; y: number; message: Message } | undefined;
let swipedClick = false;

function messageAuthor(item: MessagePreview) {
  return item.authorId === account.value?.id ? 'Вы' : item.author || thread.value?.peer || 'Участник';
}
function preview(item: MessagePreview) {
  if (item.deleted) return 'Сообщение удалено';
  return item.body && item.kind !== 'sticker' ? item.body : item.kind === 'photo' ? 'Фотография' : 'Стикер';
}
function focusComposer() { void nextTick(() => composer.value?.focus({ preventScroll: true })); }
function startReply(message: Message) {
  if (message.deleted || thread.value?.blocked || busy.value) return;
  messageMenu.value?.hidePopover();
  editing.value = undefined;
  replyId.value = message.id;
  focusComposer();
}
function startEdit(message: Message) {
  messageMenu.value?.hidePopover();
  replyId.value = undefined;
  picker.value = false;
  editText.value = message.body;
  editing.value = message;
  focusComposer();
}
function resetSwipe() {
  gesture = undefined;
  swipeId.value = undefined;
  swipeOffset.value = 0;
}
function swipeStart(event: PointerEvent, message: Message) {
  swipedClick = false;
  if (event.pointerType !== 'touch' || !event.isPrimary || message.deleted || thread.value?.blocked || busy.value) return;
  gesture = { pointer: event.pointerId, x: event.clientX, y: event.clientY, message };
}
function swipeMove(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.pointer) return;
  const horizontal = event.clientX - gesture.x;
  const vertical = Math.abs(event.clientY - gesture.y);
  if (vertical > 12 && vertical >= Math.abs(horizontal)) { resetSwipe(); return; }
  if (horizontal < 8 && !swipeId.value) return;
  swipeId.value = gesture.message.id;
  swipeOffset.value = Math.max(0, Math.min(horizontal * .65, 48));
}
function swipeEnd(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.pointer) return;
  const { x, y, message } = gesture;
  const horizontal = event.clientX - x;
  resetSwipe();
  if (horizontal >= 56 && horizontal > Math.abs(event.clientY - y) * 1.4) {
    swipedClick = true;
    startReply(message);
  }
}
function stopSwipeClick(event: MouseEvent) {
  if (!swipedClick || !event.detail) return;
  swipedClick = false;
  event.preventDefault();
  event.stopPropagation();
}
function messageContextMenu(event: MouseEvent, message: Message) {
  if (message.deleted || (thread.value?.blocked && message.authorId !== account.value?.id)) return;
  event.preventDefault();
  void openMessageMenu(message, event);
}
async function openMessageMenu(message: Message, event: MouseEvent) {
  if (message.deleted || busy.value) return;
  const popover = messageMenu.value;
  if (!popover) return;
  const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
  actionId.value = message.id;
  await nextTick();
  if (!popover.matches(':popover-open')) popover.showPopover();
  const x = event.type === 'contextmenu' ? event.clientX : bounds.right;
  const y = event.type === 'contextmenu' ? event.clientY : bounds.bottom;
  Object.assign(popover.style, {
    left: Math.max(8, Math.min(x - popover.offsetWidth, window.innerWidth - popover.offsetWidth - 8)) + 'px',
    top: (y + popover.offsetHeight + 8 < window.innerHeight ? y + 4 : Math.max(8, y - popover.offsetHeight - 4)) + 'px',
  });
  popover.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({ preventScroll: true });
}
function confirmDelete(message: Message) {
  messageMenu.value?.hidePopover();
  pendingDelete.value = message;
  deleteDialog.value?.showModal();
}
async function changeMessage(message: Message, action: 'edit' | 'delete') {
  if (busy.value) return;
  const version = generation;
  if (action === 'delete') deleteDialog.value?.close();
  busy.value = true;
  sendError.value = '';
  try {
    const updated = await $fetch<Message>(threadPath.value + '/messages', {
      method: 'PATCH', body: { ...threadQuery.value, id: message.id, action, body: editText.value.trim() },
    });
    if (version === generation) {
      mergeMessages([updated]);
      if (action === 'edit' || editing.value?.id === message.id) editing.value = undefined;
      if (updated.deleted && replyId.value === message.id) replyId.value = undefined;
      await load();
    }
    if (!disposed) await refreshChats();
  } catch (error) {
    if (version === generation) sendError.value = campusWritingError(error) ?? (action === 'edit' ? 'Не удалось сохранить сообщение.' : 'Не удалось удалить сообщение.');
  } finally { busy.value = false; }
}
function jumpToMessage(id: number) {
  const element = scroller.value?.querySelector<HTMLElement>('[data-message-id="' + id + '"]');
  if (!element) return;
  highlighted.value = id;
  element.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
const paging = ref(false);
const hasOlder = ref(false);
const atBottom = ref(true);
const scroller = ref<HTMLElement>();
const composer = ref<HTMLTextAreaElement>();
const visualHeight = ref(0);
const keyboardOpen = ref(false);
function keyboardTarget(event: KeyboardEvent) {
  const target = event.target instanceof Element ? event.target : document.activeElement;
  return !!target?.closest('input, textarea, select, button, a, [contenteditable], [role="textbox"], [role="combobox"], [role="menu"], summary');
}
function typeIntoChat(event: KeyboardEvent) {
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
      event.ctrlKey || event.metaKey || event.altKey || Array.from(event.key).length !== 1 ||
      !thread.value || thread.value.blocked || picker.value || !composer.value || keyboardTarget(event) ||
      document.querySelector('dialog[open], :popover-open')) return;
  event.preventDefault();
  insertEmoji(event.key);
}
function focusNewChat() {
  const desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const focused = document.activeElement;
  if (desktop && (!focused || focused === document.body || focused.matches('.v8-chat-row-link, .v9-quick-contacts a'))) {
    focusComposer();
  }
}
function viewportChanged() { const viewport = window.visualViewport; visualHeight.value = viewport?.height || window.innerHeight; keyboardOpen.value = (window.innerHeight - visualHeight.value) > 120; if (atBottom.value) void bottom(); }
let generation = 0;
let disposed = false;
let mounted = false;
let readCursor = 0;
let latestLoaded: number | undefined;
let reading = false;
let loadingThread = false;
let queued = false;

const filtered = computed(() => chats.value.filter(chat =>
  (!unreadOnly.value || chat.unread > 0) && (!query.value.trim() || [chat.peer, chat.body, chat.kind === 'community' ? chat.city : undefined].some(text => text?.toLowerCase().includes(query.value.trim().toLowerCase())))));
const avatarStyle = (id: number) => ({ '--avatar-hue': String(id * 47 % 360) });
const dateKey = (date: string) => new Date(date).toLocaleDateString('sv-SE', { timeZone: 'Europe/Moscow' });
const clock = (date?: string) => date ? new Date(date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Moscow' }) : '';
function dayLabel(date: string) {
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  if (dateKey(date) === dateKey(today.toISOString())) return 'Сегодня';
  if (dateKey(date) === dateKey(yesterday.toISOString())) return 'Вчера';
  return campusDate(date);
}
const previewDate = (date?: string) => !date ? '' : dateKey(date) === dateKey(new Date().toISOString()) ? clock(date) : new Date(date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', timeZone: 'Europe/Moscow' });
function nearBottom() {
  const el = scroller.value;
  return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 90;
}
function mergeMessages(items: Message[]) {
  messages.value = [...new Map([...messages.value, ...items].map(item => [item.id, item])).values()].sort((a,b) => a.id - b.id);
}
async function markRead() {
  const last = messages.value.at(-1);
  if (disposed || !last || !activeKey.value || !thread.value || !nearBottom() || document.hidden || reading || last.id <= readCursor) return;
  const path = threadPath.value, params = threadQuery.value, version = generation;
  let saved = false;
  reading = true;
  try {
    await $fetch(path + '/read', { method: 'PUT', body: { ...params, id: last.id } });
    saved = true;
    if (version === generation) {
      readCursor = Math.max(readCursor, last.id);
      await refreshChats();
    }
  } catch { /* Retry when the conversation is visible again. */ }
  finally {
    reading = false;
    if (!disposed && (version !== generation || saved)) void markRead();
  }
}
async function bottom() {
  await nextTick();
  if (disposed) return;
  if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight;
  atBottom.value = true;
  void markRead();
}
function handleScroll() {
  atBottom.value = nearBottom();
  if (atBottom.value) void markRead();
}
async function load() {
  if (disposed || !activeKey.value || !account.value) return;
  const path = threadPath.value, params = threadQuery.value, key = activeKey.value;
  if (loadingThread) { queued = true; return; }
  const version = generation;
  const follow = nearBottom(), first = !thread.value;
  loadingThread = true;
  if (first) loading.value = true;
  try {
    const result = await $fetch<Thread>(path + '/messages', { query: params });
    if (version !== generation || activeKey.value !== key) return;
    const incoming = [...result.messages];
    const newest = incoming.at(-1)?.id ?? 0;
    let cursor = incoming[0]?.id;
    let more = result.hasOlder;
    const mutation = thread.value && result.revision !== thread.value.revision;
    const floor = mutation ? messages.value[0]?.id : latestLoaded;
    while (floor !== undefined && cursor && cursor > floor && more) {
      const earlier = await $fetch<Thread>(path + '/messages', { query: { ...params, before: cursor } });
      if (version !== generation || activeKey.value !== key) return;
      incoming.unshift(...earlier.messages);
      more = earlier.hasOlder;
      cursor = earlier.messages[0]?.id;
    }
    thread.value = result;
    readCursor = Math.max(readCursor, result.readId);
    latestLoaded = newest;
    if (first) hasOlder.value = result.hasOlder;
    mergeMessages(incoming);
    error.value = '';
    if (first || follow) await bottom();
    else atBottom.value = nearBottom();
    if (first && !result.blocked) focusNewChat();
  } catch {
    if (version === generation) error.value = 'Не удалось загрузить разговор.';
  } finally {
    if (version === generation) loading.value = false;
    loadingThread = false;
    if (!disposed && queued) { queued = false; void load(); }
  }
}
watch(activeKey, key => {
  closeMenu();
  messageMenu.value?.hidePopover();
  deleteDialog.value?.close();
  pendingDelete.value = undefined;
  editing.value = undefined;
  replyId.value = undefined;
  highlighted.value = undefined;
  resetSwipe();
  generation++;
  picker.value=false;
  pickerTab.value = 'emoji';
  thread.value = undefined;
  messages.value = [];
  error.value = '';
  sendError.value = '';
  readCursor = 0;
  latestLoaded = undefined;
  atBottom.value = true;
  hasOlder.value = false;
  paging.value = false;
  loading.value = !!key && !!account.value;
  if (mounted) void load();
}, { immediate: true });
watch(signal, () => {
  if (!mounted || !account.value) return;
  void refreshChats();
  if (activeKey.value) void load();
});
function visibility() { if (!document.hidden) { void refreshChats(); void load(); } }
onMounted(() => { mounted = true; if (account.value) void refreshChats(); void load(); document.addEventListener('visibilitychange', visibility); window.addEventListener('keydown', typeIntoChat); window.visualViewport?.addEventListener('resize',viewportChanged); viewportChanged(); });
onBeforeUnmount(() => { disposed = true; queued = false; generation++; document.removeEventListener('visibilitychange', visibility); window.removeEventListener('keydown', typeIntoChat); window.visualViewport?.removeEventListener('resize',viewportChanged); });

async function send(sticker?:string) {
  if (editing.value) {
    if (editText.value.trim()) await changeMessage(editing.value, 'edit');
    return;
  }
  const text = sticker || body.value.trim(), id = active.value, key = activeKey.value, version = generation;
  const group = !!room.value;
  const image = sticker ? '' : photo.value;
  const kind = sticker ? 'sticker' : image ? 'photo' : 'text';
  if ((!text&&!image) || busy.value || preparing.value || !thread.value || thread.value.blocked) return;
  const target = reply.value?.deleted ? undefined : replyId.value;
  const identity=JSON.stringify([kind,text,image,target]);
  let requestId: string | undefined;
  if (!group) {
    const previous = pendingRequests.get(id);
    const request = previous?.text === identity ? previous : { text: identity, key: crypto.randomUUID() };
    pendingRequests.set(id, request);
    requestId = request.key;
  }
  busy.value = true;
  sendError.value = '';
  try {
    const message = await $fetch<Message>(threadPath.value + '/messages', {
      method: 'POST', body: group ? { ...threadQuery.value, body: text, replyTo: target } : { body: text, kind, image: image || undefined, requestId, replyTo: target },
    });
    if (!group) pendingRequests.delete(id);
    if (!sticker && (drafts[key] || '').trim() === text) drafts[key] = '';
    if(image && photos[id]===image)delete photos[id];
    if(sticker && version===generation)picker.value=false;
    if (version === generation) {
      if (replyId.value === target) replyId.value = undefined;
      mergeMessages([message]);
      await bottom();
      composer.value?.focus();
    }
    if (!disposed) await refreshChats();
  } catch (error) {
    if (version === generation) sendError.value = campusWritingError(error) ?? 'Сообщение не отправлено. Попробуй ещё раз.';
  } finally { busy.value = false; }
}
function enter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  void send();
}
async function more() {
  const first = messages.value[0], el = scroller.value, version = generation;
  if (!first || paging.value || !el) return;
  paging.value = true;
  const height = el.scrollHeight, top = el.scrollTop;
  try {
    const result = await $fetch<Thread>(threadPath.value + '/messages', { query: { ...threadQuery.value, before: first.id } });
    if (version !== generation) return;
    mergeMessages(result.messages);
    hasOlder.value = result.hasOlder;
    await nextTick();
    el.scrollTop = top + el.scrollHeight - height;
  } catch { if (version === generation) error.value = 'Не удалось загрузить ранние сообщения.'; }
  finally { if (version === generation) paging.value = false; }
}
useHead({ title: 'Сообщения · IThub Socialnet' });
</script>

<template>
  <div class="v8-chat-page" :class="{'keyboard-open':keyboardOpen}" :style="visualHeight?{'--v9-visual-height':visualHeight+'px'}:undefined">
    <div v-if="!account" class="v4-panel v8-chat-empty">
      <SvgIcon icon="icon-chat"/><h2>Войди, чтобы общаться</h2><NuxtLink class="v4-button primary" :to="{path:'/auth',query:{next:route.fullPath}}">Войти</NuxtLink>
    </div>
    <div v-else class="v8-messenger" :class="{ 'has-active': activeKey }">
      <aside class="v8-conversations" aria-label="Диалоги">
        <div class="v8-conversation-tools">
          <div class="v8-list-title"><h2>Диалоги <span>{{chats.length}}</span></h2><NuxtLink to="/friends" aria-label="Новый диалог" class="v8-chat-icon-button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></NuxtLink></div>
          <label class="v8-chat-search"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input v-model="query" type="search" aria-label="Поиск диалогов" placeholder="Поиск по диалогам"></label>
          <div class="v8-chat-filters"><button type="button" :aria-pressed="!unreadOnly" @click="unreadOnly=false">Все</button><button type="button" :aria-pressed="unreadOnly" @click="unreadOnly=true">Непрочитанные <b v-if="chatUnread">{{chatUnread}}</b></button></div>
        </div>
        <p v-if="preferenceError" role="alert" class="v4-error conversation-feedback">{{ preferenceError }}</p>
        <div class="v8-conversation-list" @scroll.passive="closeMenu">
          <p v-if="(listStatus==='pending'||roomStatus==='pending')&&!chats.length" class="v8-list-empty">Загружаем диалоги…</p>
          <div v-else-if="(listError||roomError)&&!chats.length" class="v8-list-empty"><p>Диалоги недоступны</p><button class="v4-button" @click="refreshChats()">Повторить</button></div>
          <div v-else-if="!filtered.length" class="v8-list-empty"><SvgIcon icon="icon-chat"/><strong>{{chats.length?'Ничего не найдено':'Здесь будут твои диалоги'}}</strong><NuxtLink v-if="!chats.length" to="/friends" class="v4-link">Найти собеседника</NuxtLink></div>
          <article v-for="chat in filtered" :key="chat.key" class="v8-conversation" :class="{ selected: activeKey === chat.key }">
            <NuxtLink v-if="chat.kind === 'direct'" :to="'/profile/' + chat.peerId" class="v8-chat-avatar" :style="avatarStyle(chat.peerId)" :aria-label="'Профиль ' + chat.peer">
              <CampusAvatar :name="chat.peer" :avatar="chat.peerAvatar" />
            </NuxtLink>
            <span v-else class="v8-chat-avatar community-conversation-avatar"><SvgIcon :icon="chat.icon" /></span>
            <NuxtLink :to="conversationRoute(chat)" class="v8-chat-row-link" :aria-current="activeKey === chat.key ? 'page' : undefined">
              <div>
                <strong>{{ chat.peer }}</strong>
                <span v-if="chat.pinnedAt" class="conversation-status" title="Закреплён" aria-label="Закреплён">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m8 16-5 5m5-5 2-5 5-2 2-5 4 4-5 2-2 5z" /></svg>
                </span>
                <span v-if="chat.muted" class="conversation-status" title="Уведомления выключены" aria-label="Уведомления выключены">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 4l16 16M9 10v-1a3 3 0 0 1 6 0v3m2 4H7l2-3m2 6h2" /></svg>
                </span>
                <time>{{ previewDate(chat.createdAt) }}</time>
              </div>
              <div><span class="v8-chat-preview">{{ chat.kind === 'community' ? (chat.city || 'Все кампусы') + ' · ' : '' }}{{ chat.authorId === account.id ? 'Вы: ' : '' }}{{ chat.body || (chat.kind === 'community' ? 'Чат сообщества' : 'Начни разговор') }}</span><b v-if="chat.unread" class="v8-unread-pill">{{chat.unread}}</b></div>
            </NuxtLink>
            <button type="button" class="v8-chat-icon-button conversation-more" :aria-label="'Настройки диалога ' + chat.peer" aria-controls="conversation-actions" :aria-expanded="menuOpen && menuKey === chat.key" @click="toggleMenu(chat, $event)">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></svg>
            </button>
          </article>
        </div>
      </aside>

      <section v-if="activeKey" class="v8-chat-thread" aria-label="Переписка">
        <header class="v8-thread-header">
          <NuxtLink to="/chats" class="v8-chat-icon-button v8-chat-back" aria-label="Назад к диалогам"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg></NuxtLink>
          <NuxtLink v-if="thread && room" :to="roomDetails" class="v8-thread-person">
            <span class="v8-chat-avatar community-conversation-avatar"><SvgIcon :icon="thread.icon || 'icon-users'" /></span>
            <div><h2>{{ thread.peer }}</h2><span>{{ city || 'Все кампусы' }} · Сообщество</span></div>
          </NuxtLink>
          <NuxtLink v-else-if="thread" :to="'/profile/' + thread.peerId" class="v8-thread-person">
            <span class="v8-chat-avatar" :style="avatarStyle(thread.peerId)"><CampusAvatar :name="thread.peer" :avatar="thread.peerAvatar" /></span>
            <div><h2>{{ thread.peer }}</h2><span>Открыть профиль</span></div>
          </NuxtLink>
          <h2 v-else>Переписка</h2>
          <NuxtLink v-if="thread && !room && canModerate(account?.role)" :to="{path:'/admin',query:{user:thread.peerId}}" class="v8-chat-icon-button" aria-label="Модерация собеседника"><CampusGlyph name="shield" /></NuxtLink>
          <NuxtLink v-if="thread && !room" :to="'/profile/' + thread.peerId" class="v8-chat-icon-button" aria-label="Посмотреть профиль"><SvgIcon icon="icon-profile" /></NuxtLink>
        </header>
        <div ref="scroller" class="v8-chat-history" @scroll.passive="handleScroll">
          <div v-if="loading&&!thread" class="v8-chat-empty"><span class="v8-chat-spinner"></span><p>Загружаем сообщения…</p></div>
          <div v-else-if="!thread" class="v8-chat-empty"><SvgIcon icon="icon-chat"/><h2>Разговор недоступен</h2><button class="v4-button" @click="load()">Повторить</button></div>
          <template v-else>
            <button v-if="hasOlder" type="button" class="v8-history-more" :disabled="paging" @click="more">{{paging?'Загрузка…':'Загрузить ранние сообщения'}}</button>
            <p v-if="error" class="v8-history-more" role="alert">{{error}} <button @click="load()">Повторить</button></p>
            <div v-if="!messages.length" class="v8-chat-empty"><SvgIcon icon="icon-chat"/><h2>Начни разговор</h2><p>{{ room ? 'Напиши первое сообщение в сообщество.' : 'Отправь первое сообщение собеседнику.' }}</p></div>
            <div v-else class="v8-message-stack">
              <template v-for="(message,index) in messages" :key="message.id">
                <div v-if="!index||dateKey(message.createdAt)!==dateKey(messages[index-1]!.createdAt)" class="v8-message-day"><span>{{dayLabel(message.createdAt)}}</span></div>
                <div class="v8-message-row" :data-message-id="message.id" :class="{own:message.authorId===thread.accountId, compact:index&&messages[index-1]!.authorId===message.authorId&&dateKey(messages[index-1]!.createdAt)===dateKey(message.createdAt), 'message-highlighted': highlighted === message.id}">
                  <span v-if="message.authorId !== thread.accountId" class="v9-incoming-avatar"
                    :class="{ hidden: index && messages[index - 1]!.authorId === message.authorId && dateKey(messages[index - 1]!.createdAt) === dateKey(message.createdAt) }"
                    :style="avatarStyle(room ? message.authorId : thread.peerId)">
                    <CampusAvatar :name="message.author || thread.peer" :avatar="message.avatar || (!room ? thread.peerAvatar : undefined)" />
                  </span>
                  <div class="v9-message-content" :class="{ 'message-swiping': swipeId === message.id }"
                    :style="swipeId === message.id ? { translate: swipeOffset + 'px' } : undefined">
                    <div class="v8-message-bubble" :class="{ 'is-sticker': !message.deleted && message.kind === 'sticker', 'is-photo': !message.deleted && message.kind === 'photo' }"
                      @pointerdown="swipeStart($event, message)" @pointermove="swipeMove" @pointerup="swipeEnd" @pointercancel="resetSwipe"
                      @click.capture="stopSwipeClick" @contextmenu="messageContextMenu($event, message)">
                      <div v-if="room && message.author && message.authorId !== thread.accountId" class="community-message-author">
                        <NuxtLink :to="'/profile/' + message.authorId">{{ message.author }}</NuxtLink>
                        <span v-if="message.moderator" class="v4-badge">Модератор</span>
                      </div>
                      <button v-if="message.replyTo && !message.deleted" type="button" class="message-quote"
                        :disabled="!messages.some(item => item.id === message.replyTo?.id)"
                        @click="jumpToMessage(message.replyTo.id)">
                        <strong>{{ messageAuthor(message.replyTo) }}</strong>
                        <span>{{ preview(message.replyTo) }}</span>
                      </button>
                      <p v-if="message.deleted" class="message-deleted">Сообщение удалено</p>
                      <img v-else-if="message.kind === 'sticker'" :src="campusAvatarPath(message.body)" alt="Стикер" class="v11-sticker">
                      <template v-else-if="message.kind === 'photo'">
                        <button type="button" class="v11-photo-open" aria-label="Открыть фотографию" @click="showPhoto('/api/chats/' + active + '/photo/' + message.id)">
                          <img :src="'/api/chats/' + active + '/photo/' + message.id" alt="Фотография в сообщении" @load="atBottom && bottom()">
                        </button>
                        <p v-if="message.body">{{ message.body }}</p>
                      </template>
                      <p v-else>{{ message.body }}</p>
                    </div>
                    <div class="v8-message-meta">
                      <span v-if="message.editedAt && !message.deleted">изм.</span>
                      <time :datetime="message.createdAt">{{ clock(message.createdAt) }}</time>
                      <span v-if="!message.deleted && !room && message.authorId === thread.accountId" class="v8-message-check" :aria-label="message.id <= thread.peerRead ? 'Прочитано' : 'Отправлено'" :title="message.id <= thread.peerRead ? 'Прочитано' : 'Отправлено'">
                        <CampusGlyph :name="message.id <= thread.peerRead ? 'check-check' : 'check'" />
                      </span>
                      <button v-if="!message.deleted && (!thread.blocked || message.authorId === thread.accountId)" type="button" class="message-more" aria-label="Действия с сообщением"
                        aria-controls="message-actions" :aria-disabled="busy" @click="openMessageMenu(message, $event)">
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>
                      </button>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </template>
        </div>
        <button v-if="thread&&!atBottom" class="v8-jump-bottom v8-chat-icon-button" aria-label="К последним сообщениям" @click="bottom"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></button>
        <footer v-if="thread" class="v8-composer">
          <p v-if="sendError" role="alert" class="v4-error">{{sendError}}</p>
          <div v-if="(reply || editing) && !thread.blocked" class="composer-context">
            <svg v-if="reply" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 10-5 5 5 5m-5-5h10a5 5 0 0 0 5-5V4"/></svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h8M4 16l-1 5 5-1L20 8l-4-4Z"/></svg>
            <div class="message-quote">
              <strong>{{ reply ? (reply.authorId === account.id ? 'Ответ на своё сообщение' : 'Ответ для ' + messageAuthor(reply)) : 'Редактирование сообщения' }}</strong>
              <span>{{ preview((reply || editing)!) }}</span>
            </div>
            <button type="button" class="v11-composer-action" :aria-label="reply ? 'Отменить ответ' : 'Отменить редактирование'"
              :disabled="busy" @click="replyId = undefined; editing = undefined">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
            </button>
          </div>
          <div v-if="photo&&!thread.blocked&&!editing" class="v11-photo-preview"><img :src="photo" alt="Фото для отправки"><span>Фотография готова к отправке</span><button type="button" class="v4-button" :disabled="busy" @click="delete photos[active]">Убрать</button></div>
          <div v-if="picker&&!thread.blocked" class="v11-emoji-picker"><div class="v8-chat-filters"><button :aria-pressed="pickerTab==='emoji'" @click="pickerTab='emoji'">Эмодзи</button><button v-if="!room&&!editing" :aria-pressed="pickerTab==='sticker'" @click="pickerTab='sticker'">Стикеры</button><button aria-label="Закрыть" @click="picker=false">×</button></div><div v-if="pickerTab==='emoji'" class="v11-emoji-grid"><button v-for="emoji in emojis" :key="emoji" @click="insertEmoji(emoji)">{{emoji}}</button></div><div v-else class="v11-sticker-grid"><button v-for="sticker in campusAvatars" :key="sticker.id" :disabled="busy" :aria-label="'Отправить стикер '+sticker.name" @click="send(sticker.id)"><img :src="campusAvatarPath(sticker.id)" :alt="sticker.name"></button></div></div>
          <form v-if="!thread.blocked" @submit.prevent="send()">
            <input v-if="!room" ref="fileInput" hidden type="file" accept="image/jpeg,image/png,image/webp" @change="choosePhoto">
            <button v-if="!room&&!editing" type="button" class="v11-composer-action" aria-label="Прикрепить фотографию" :disabled="busy||preparing" @click="fileInput?.click()"><svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round"><path d="m8 13 6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l9-9"/></svg></button>
            <button type="button" class="v11-composer-action" :aria-label="room ? 'Эмодзи' : 'Эмодзи и стикеры'" :aria-expanded="picker" @click="picker=!picker"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/></svg></button>
            <textarea ref="composer" v-model="inputText" :aria-label="editing ? 'Правка сообщения' : 'Сообщение'" :placeholder="room ? 'Сообщение в сообщество…' : 'Напиши сообщение…'" maxlength="2000" rows="1" @keydown.enter="enter"/>
            <button class="v8-send" type="submit" :disabled="busy||preparing||(!inputText.trim()&&(!!editing||!photo))" :aria-label="editing ? 'Сохранить сообщение' : 'Отправить сообщение'">
              <svg v-if="editing" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
              <svg v-else viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 3-7 18-3.5-7.5L3 10zM10.5 13.5 21 3"/></svg>
            </button>
          </form>
          <p v-if="thread.blocked" class="v4-muted">Отправка сообщений недоступна.</p>
          <div v-else class="v8-composer-hint"><span>Enter — {{ editing ? 'сохранить' : 'отправить' }} · Shift+Enter — новая строка</span><span v-if="inputText.length">{{inputText.length}} / 2000</span></div>
        </footer>
      </section>
      <section v-else class="v8-chat-thread v8-chat-placeholder">
        <div class="v8-chat-empty"><span class="v8-placeholder-icon"><SvgIcon icon="icon-chat"/></span><h2>Твоя переписка</h2><p>Выбери диалог слева или познакомься с кем-нибудь новым.</p><NuxtLink to="/friends" class="v4-button">Найти собеседника</NuxtLink></div>
      </section>
    </div>
    <div id="message-actions" ref="messageMenu" popover="auto" class="conversation-actions" aria-label="Действия с сообщением">
      <template v-if="actionMessage">
        <button v-if="!thread?.blocked" type="button" @click="startReply(actionMessage)">Ответить</button>
        <template v-if="actionMessage.authorId === account?.id">
          <button v-if="actionMessage.kind !== 'sticker' && !thread?.blocked" type="button" @click="startEdit(actionMessage)">Редактировать</button>
          <button type="button" class="delete-message-action" @click="confirmDelete(actionMessage)">Удалить</button>
        </template>
      </template>
    </div>
    <dialog ref="deleteDialog" class="delete-message-dialog" aria-labelledby="delete-message-title">
      <h2 id="delete-message-title">Удалить сообщение?</h2>
      <p>Текст и вложение исчезнут у всех участников переписки.</p>
      <div>
        <button type="button" class="v4-button" autofocus @click="deleteDialog?.close()">Отмена</button>
        <button v-if="pendingDelete" type="button" class="v4-button delete-confirm" @click="changeMessage(pendingDelete, 'delete')">Удалить</button>
      </div>
    </dialog>
    <div id="conversation-actions" ref="menu" popover="auto" class="conversation-actions" aria-label="Настройки диалога" @toggle="menuOpen = menu?.matches(':popover-open') ?? false">
      <template v-if="menuChat">
        <button type="button" :disabled="preferencePending || (!menuChat.pinnedAt && pinCount >= maxPinnedChats)" @click="updatePreference({ pinned: !menuChat.pinnedAt })">
          {{ menuChat.pinnedAt ? 'Открепить' : 'Закрепить' }}
          <small v-if="!menuChat.pinnedAt && pinCount >= maxPinnedChats">Лимит {{ maxPinnedChats }}</small>
        </button>
        <button type="button" :disabled="preferencePending" @click="updatePreference({ muted: !menuChat.muted })">
          {{ menuChat.muted ? 'Включить уведомления' : 'Заглушить' }}
        </button>
      </template>
    </div>
    <dialog ref="lightbox" class="v11-photo-dialog" @click.self="lightbox?.close()"><button class="v4-button" @click="lightbox?.close()">Закрыть ×</button><img :src="viewedPhoto||undefined" alt="Фотография"></dialog>
  </div>
</template>

<style scoped>
.conversation-more { width: 28px; height: 32px; opacity: 0; flex: none; }
.conversation-more svg { width: 17px; height: 17px; }
.v8-conversation:hover .conversation-more, .v8-conversation:focus-within .conversation-more, .conversation-more[aria-expanded="true"] { opacity: 1; }
.v8-chat-row-link > div:first-child { justify-content: start; gap: 5px; }
.v8-chat-row-link time { margin-inline-start: auto; }
.conversation-status { flex: none; display: inline-flex; color: #c8b2d5; }
.conversation-status svg { width: 13px; height: 13px; }
.community-conversation-avatar { display: grid; place-items: center; color: #d1ace3; background: #22142c; }
.community-conversation-avatar svg { width: 21px; height: 21px; }
.community-message-author { display: flex; align-items: center; flex-wrap: wrap; gap: 5px; margin-bottom: 4px; color: #f0d7ff; font-weight: 720; font-size: 13px; }
.community-message-author .v4-badge { font-size: 10px; }
.conversation-actions { position: fixed; inset: auto; min-width: 188px; margin: 0; padding: 5px; color: #d0c2e3; background: #1c1520; border: 1px solid var(--v4-line); border-radius: 12px; box-shadow: 0 8px 26px #25143829; }
.conversation-actions button { padding: 9px 10px; display: flex; width: 100%; gap: 12px; align-items: center; justify-content: space-between; text-align: start; border: 0; background: transparent; border-radius: 7px; color: inherit; cursor: pointer; font-size: 13px; }
.conversation-actions button:is(:hover, :focus-visible) { background: #23142a; }
.conversation-actions button:disabled { opacity: .58; cursor: default; }
.conversation-actions small { font-size: 11px; }
.v8-message-check { display: inline-flex; align-items: center; margin-inline-start: 4px; }
.v8-message-check .campus-glyph { width: 15px; height: 15px; }
.conversation-feedback { padding: 8px 16px; }
.v8-chat-history { overflow-x: hidden; }
.v8-message-bubble { touch-action: pan-y pinch-zoom; }
.v9-message-content { transition: translate .16s ease-out; }
.v9-message-content.message-swiping { transition: none; }
.message-highlighted .v8-message-bubble { outline: 2px solid #a254c9; outline-offset: 2px; }
.message-quote {
  display: grid;
  gap: 3px;
  width: 100%;
  min-width: 0;
  padding: 7px 9px;
  margin-bottom: 6px;
  border: 0;
  border-inline-start: 3px solid #552f6a;
  border-radius: 6px;
  background: #ffffff19;
  color: inherit;
  text-align: start;
  font-size: 12px;
}
button.message-quote:not(:disabled) { cursor: pointer; }
.message-quote strong, .message-quote span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.message-quote span { opacity: .83; }
.own .message-quote, .is-sticker .message-quote, .composer-context .message-quote {
  background: #22142a;
  color: #d3b3e5;
  border-inline-start-color: #9c4fc3;
}
.composer-context {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  margin-bottom: 7px;
  color: #d1ace1;
}
.composer-context > svg { width: 20px; height: 20px; }
.composer-context .message-quote { margin: 0; }
.message-deleted { font-style: italic; opacity: .73; }
.message-more {
  width: 28px;
  height: 26px;
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0;
}
.message-more svg { width: 17px; height: 17px; }
.v8-message-row:hover .message-more, .message-more:focus-visible { opacity: 1; }
.message-more:is(:hover, :focus-visible) { background: #22142c; }
.conversation-actions .delete-message-action { color: #e7a9bf; }
.delete-message-dialog {
  width: min(360px, calc(100vw - 32px));
  padding: 20px;
  margin: auto;
  border: 1px solid var(--v4-line);
  border-radius: 16px;
  color: var(--v4-ink);
  background: #1c1520;
}
.delete-message-dialog::backdrop { background: #20172980; }
.delete-message-dialog h2 { font-size: 19px; }
.delete-message-dialog p { margin-block: 9px 16px; color: var(--v4-muted); }
.delete-message-dialog > div { display: flex; gap: 8px; justify-content: flex-end; }
.delete-confirm { color: #e7a9bf; }
@media (hover: none) { .message-more { opacity: 1; min-height: 32px; } }
@media (prefers-reduced-motion: reduce) { .v9-message-content { transition: none; } }
@media (hover: none) { .conversation-more { opacity: 1; } }
</style>
