<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
type Community = { slug: string; title: string; summary: string; icon: string; accent: string; rules: string; members: number; joined: number; topics: number };
const route = useRoute();
const { data: session } = await useCampusAccount();
const { data: locations } = await useFetch<Record<string, unknown>>('/api/locations');
const city = computed(() => {
  const value = typeof route.query.city === 'string' ? route.query.city : session.value?.account?.city || '';
  return locations.value && Object.hasOwn(locations.value, value) ? value : '';
});
const { data: spaces, error, status, refresh } = await useFetch<Community[]>('/api/communities', { query: { city } });
const open = computed(() => spaces.value?.find(space => space.slug === route.query.space));
const mine = ref(false);
const busy = ref('');
const feedback = ref('');
const visible = computed(() => spaces.value?.filter(space => !mine.value || space.joined) ?? []);
async function join(space: Community) {
  if (!session.value?.account) return navigateTo('/auth');
  if (busy.value) return;
  busy.value = space.slug;
  feedback.value = '';
  try {
    await $fetch(`/api/communities/${space.slug}/membership`, { method: 'PUT', body: { city: city.value, joined: !space.joined } });
    await refresh();
  } catch { feedback.value = 'Не удалось изменить участие. Попробуйте ещё раз.'; }
  finally { busy.value = ''; }
}
useHead({ title: 'Сообщества · ITHub Socialnet' });
</script>

<template>
  <div class="communities">
    <NuxtLink v-if="open" :to="{ path: '/communities', query: { city } }">← К сообществам</NuxtLink>
    <header class="community-hero" :data-accent="open?.accent">
      <SvgIcon :icon="open?.icon || 'icon-users'" />
      <h1>{{ open?.title || 'Сообщества' }}</h1>
      <p>{{ open?.summary || 'Найди своё тематическое пространство' }} · {{ city || 'Все города' }}</p>
    </header>
    <nav v-if="!open" class="community-controls" aria-label="Город и участие">
      <NuxtLink class="campus-button" :aria-current="!city ? 'page' : undefined" to="/communities?city=">Все города</NuxtLink>
      <NuxtLink v-for="name in Object.keys(locations ?? {})" :key="name" class="campus-button" :aria-current="city === name ? 'page' : undefined" :to="{ path: '/communities', query: { city: name } }">{{ name }}</NuxtLink>
      <button v-if="session?.account" class="campus-button" :aria-pressed="mine" @click="mine = !mine">Мои сообщества</button>
    </nav>
    <p v-if="feedback" role="alert">{{ feedback }}</p>
    <p v-if="error" role="alert">Сообщества недоступны. <button @click="refresh()">Повторить</button></p>
    <p v-else-if="status === 'pending'" role="status">Загружаем сообщества…</p>
    <section v-else-if="open" class="campus-panel community-detail">
      <p>Участников: {{ open.members }} · Тем: {{ open.topics }}</p>
      <p v-if="open.rules">{{ open.rules }}</p>
      <div class="community-controls">
        <button class="campus-button primary" :disabled="!!busy" @click="join(open)">{{ open.joined ? 'Выйти из сообщества' : 'Вступить' }}</button>
        <NuxtLink class="campus-button" :to="{ path: '/ideas', query: { topic: open.slug, city } }">Открыть обсуждения ↗</NuxtLink>
      </div>
    </section>
    <section v-else class="community-grid" aria-label="Тематические пространства">
      <article v-for="space in visible" :key="space.slug" class="campus-panel community-card" :data-accent="space.accent">
        <SvgIcon :icon="space.icon" />
        <h2><NuxtLink :to="{ path: '/communities', query: { space: space.slug, city } }">{{ space.title }} ↗</NuxtLink></h2>
        <p>{{ space.summary }}</p><small>{{ space.members }} участников · {{ space.topics }} тем</small>
        <button class="campus-button" :aria-pressed="!!space.joined" :disabled="!!busy" @click="join(space)">{{ space.joined ? 'Выйти' : 'Вступить' }}</button>
      </article>
      <p v-if="!visible.length">В этой подборке пока нет сообществ.</p>
    </section>
  </div>
</template>

<style scoped lang="less">
.communities { max-width: 1000px; margin: auto; overflow-wrap: anywhere; }
.community-hero { padding: clamp(18px, 4vw, 36px); border-radius: 20px; background: repeating-radial-gradient(ellipse at 92% 10%, #91a78222 0 1px, transparent 2px 13px), #e8edde; margin-block: 10px; color: #233624; }
.community-hero h1 { font-size: clamp(30px, 5vw, 52px); letter-spacing: -.06em; line-height: 1.05; }
.community-hero svg { width: 34px; height: 34px; margin-bottom: 10px; }
.community-controls { display: flex; gap: 7px; flex-wrap: wrap; margin-block: 10px; }
.community-controls [aria-current] { border-color: var(--campus-accent); font-weight: 850; }
.community-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr)); gap: 9px; }
.community-card { display: grid; justify-items: start; gap: 8px; background: #edf2e4; color: #233624; }
.community-card > svg { width: 25px; height: 25px; }
.community-card > h2 { font-size: 19px; }
.community-card > small { color: #435b45; }
[data-accent="peach"] { background-color: #f3e7d8; color: #463427; }
[data-accent="lilac"] { background-color: #eee7f6; color: #3e3150; }
</style>
