<script setup lang="ts">
const props = defineProps<{ scene: 'people' | 'projects' | 'ideas' | 'events' | 'communities' | 'auth' }>();

const startOfYear = 'https://ithub.ru/1-sentyabrya-kotoroe-vy-eshhyo-ne-videli-ili-kak-nachinaetsya-uchebnyj-god-v-ithub/';
const hackathon = 'https://ithub.ru/ii-kreativ-i-realnye-kejsy-itogi-hakatona-vizai/';
const photos = {
  auth: { src: 'https://ithub.ru/wp-content/uploads/2026/09/p1010038-549.png', source: startOfYear },
  people: { src: 'https://ithub.ru/wp-content/uploads/2026/09/unnamed-1.png', source: startOfYear },
  projects: { src: 'https://ithub.ru/wp-content/uploads/2026/06/4765e05b-ff3a-4858-a1fa-30adfe5dd460.jpg', source: hackathon },
  ideas: { src: 'https://ithub.ru/wp-content/uploads/2026/06/d248623c-58d8-424f-b313-34c881e86b55.jpg', source: hackathon },
  events: { src: 'https://ithub.ru/wp-content/uploads/2026/09/unnamed.png', source: startOfYear },
  communities: { src: 'https://static.tildacdn.com/tild3163-6130-4863-b563-333134373031/UNQN5aZyGqrJ3SuR6xBK.jpg', source: 'https://stavropol.ithub.ru/tpost/uskm2g3ji1-posvyaschenie-v-habsi' },
};
const photo = computed(() => photos[props.scene]);
</script>

<template>
  <figure :key="scene" class="campus-photo">
    <picture>
      <source media="(min-width: 1000px)" :srcset="photo.src">
      <img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"
        @error="($event.target as HTMLImageElement).hidden = true">
    </picture>
    <figcaption><a :href="photo.source" referrerpolicy="no-referrer">Фото IThub</a></figcaption>
  </figure>
</template>

<style scoped lang="less">
.campus-photo { display: none; }

@media (min-width: 1000px) {
  .campus-photo {
    position: relative;
    display: block;
    overflow: hidden;
    width: 100%;
    min-width: 0;
    height: 100%;
    min-height: 136px;
    margin: 0;
    border-radius: 12px;
    background: #1a2d1c;
    & img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    & > figcaption { position: absolute; inset: auto 8px 8px auto; }
    & a { display: inline-block; padding: 5px 8px; border-radius: 6px; background: #202c26; color: #fff; font-size: 11px; }
    & a:hover { text-decoration: underline; }
  }
  .campus-photo:has(img[hidden]) { visibility: hidden; }
}
</style>
