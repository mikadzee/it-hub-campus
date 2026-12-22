<script setup lang="ts">
import { communityChatRoute } from '#shared/chat-conversations';
import type {CampusCommunity} from '#shared/opportunities';
import SvgIcon from '~/components/shared/SvgIcon.vue';
const {data:session}=await useCampusAccount();
const route=useRoute();
const selectedCampus=useState<string>('selected-campus');
const city=computed(()=>typeof route.query.city==='string' ? route.query.city : selectedCampus.value||'');
const {data,status,error,refresh}=await useFetch<CampusCommunity[]>('/api/communities',{query:{city},default:()=>[]});
const selected=computed(()=>data.value.find(item=>item.slug===route.query.topic));
const busy = ref(false);
const message = ref('');
const mine = ref(false);
const displayed = computed(() => mine.value ? data.value.filter(item => item.joined) : data.value);
const communityRoute = (slug: string) => ({ path: '/communities', query: { topic: slug, city: city.value } });
async function membership(item: CampusCommunity) {
  if (!session.value?.account) {
    await navigateTo({ path: '/auth', query: { next: route.fullPath } });
    return;
  }
  if (busy.value) return;
  busy.value = true;
  message.value = '';
  const joiningCity = city.value;
  const joined = !item.joined;
  try {
    await $fetch('/api/communities/' + item.slug + '/membership', {
      method: 'PUT', body: { city: joiningCity, joined },
    });
    await Promise.all([refresh(), refreshNuxtData(['campus-home', 'campus-community-chats'])]);
    if (joined && city.value === joiningCity) await navigateTo(communityChatRoute(item.slug, joiningCity));
  } catch {
    message.value = 'Не удалось изменить участие.';
  } finally { busy.value = false; }
}

async function toggleNotifications(item: CampusCommunity) {
  if (busy.value) return;
  busy.value = true;
  message.value = '';
  try {
    await $fetch('/api/communities/' + item.slug + '/notifications', {
      method: 'PUT', body: { city: city.value, notifications: !item.notifications },
    });
    await refresh();
  } catch {
    message.value = 'Не удалось сохранить настройку уведомлений.';
  } finally { busy.value = false; }
}

useHead({title:'Сообщества · IThub Socialnet'});
</script>
<template>
  <div class="v4-stack">
    <NuxtLink v-if="selected" to="/communities" class="v4-link"><SvgIcon icon="icon-arrow-left" class="campus-link-arrow" aria-hidden="true" /> Все сообщества</NuxtLink>
    <header v-else class="community-heading">
      <div>
        <h1>Сообщества</h1>
        <p>Найди людей, с которыми хочется учиться, делать проекты и общаться.</p>
      </div>
      <span class="v4-badge">{{ city || 'Все кампусы' }}</span>
    </header>

    <p v-if="error" class="v4-panel" role="alert">
      Не удалось загрузить сообщества. <button class="v4-link" @click="refresh()">Повторить</button>
    </p>
    <p v-else-if="status === 'pending' && !data.length" class="v4-panel">Загружаем сообщества…</p>
    <p v-if="message" class="v4-error" role="alert">{{ message }}</p>

    <template v-if="selected">
      <header class="v4-panel community-room">
        <div class="community-room-title">
          <span class="community-room-icon"><SvgIcon :icon="selected.icon" /></span>
          <div>
            <h1>{{ selected.title }}</h1>
            <p class="v4-muted">{{ city || 'Все кампусы' }} · {{ selected.members }} участ.</p>
          </div>
        </div>
        <p>{{ selected.summary }}</p>
        <div class="v4-inline">
          <template v-if="selected.joined">
            <NuxtLink :to="communityChatRoute(selected.slug, city)" class="v4-button primary">Открыть чат</NuxtLink>
            <button type="button" class="v4-button" :aria-pressed="selected.notifications" :disabled="busy" @click="toggleNotifications(selected)">
              {{ selected.notifications ? 'Уведомления включены' : 'Уведомления выключены' }}
            </button>
            <button type="button" class="v4-button" :disabled="busy" @click="membership(selected)">Покинуть</button>
          </template>
          <button v-else type="button" class="v4-button primary" :disabled="busy" @click="membership(selected)">Вступить в сообщество</button>
        </div>
      </header>

      <p v-if="selected.rules" class="v4-panel">{{ selected.rules }}</p>

      <div class="v4-head"><h2>Темы сообщества</h2><NuxtLink :to="{ path: '/ideas', query: { category: selected.title } }" class="v4-button">Предложить идею</NuxtLink></div>
      <NuxtLink v-for="topic in selected.topics" :key="topic.id" class="v4-panel" :to="'/ideas/' + topic.id"><strong>{{ topic.title }}</strong><p>{{ topic.description }}</p></NuxtLink>
      <p v-if="!selected.topics.length" class="v4-muted">Здесь пока нет обсуждений.</p>
    </template>

    <template v-else-if="!error && status !== 'pending'">
      <div v-if="session?.account" class="v4-inline" aria-label="Фильтр сообществ">
        <button type="button" class="v4-button" :aria-pressed="!mine" @click="mine = false">Все</button>
        <button type="button" class="v4-button" :aria-pressed="mine" @click="mine = true">Мои сообщества</button>
      </div>
      <div v-if="displayed.length" class="community-grid">
        <CampusCommunityCard v-for="item in displayed" :key="item.slug" :community="item" :to="communityRoute(item.slug)" :chat-to="communityChatRoute(item.slug, city)" :busy="busy" @join="membership(item)" />
      </div>
      <p v-else class="v4-panel v4-muted">{{ mine ? 'Ты пока не вступил ни в одно сообщество этого кампуса.' : 'В этом кампусе пока нет сообществ.' }}</p>
    </template>
  </div>
</template>

<style scoped>
.community-heading { display: flex; justify-content: space-between; align-items: start; gap: 14px; padding-block: 4px 8px; }
.community-heading h1 { font-size: clamp(32px, 4vw, 52px); letter-spacing: -.06em; line-height: 1.05; margin-bottom: 8px; }
.community-heading p { max-width: 46ch; color: var(--v4-muted); line-height: 1.5; }
.community-heading .v4-badge { flex: none; }
.community-grid { display: grid; grid-template-columns: minmax(0, 1.13fr) minmax(0, 1fr); gap: 20px; }
.community-room { display: grid; gap: 14px; padding: clamp(16px, 3vw, 28px); background: linear-gradient(110deg, #1c1520 50%, #21142b); }
.community-room-title { display: flex; align-items: center; gap: 12px; }
.community-room-title h1 { font-size: clamp(23px, 3vw, 36px); letter-spacing: -.04em; }
.community-room-icon { display: grid; flex: none; place-items: center; width: 52px; height: 52px; border-radius: 14px; color: #d1abe6; background: #22142c; }
.community-room-icon svg { width: 26px; height: 26px; }
@media (max-width: 660px) {
  .community-grid { grid-template-columns: minmax(0, 1fr); gap: 15px; }
  .community-heading { flex-wrap: wrap; }
}
</style>
