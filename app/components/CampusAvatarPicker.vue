<script setup lang="ts">
import {campusAvatars,campusAvatarPath} from '#shared/campus-avatars';
const selected=defineModel<string>({default:''});
</script>
<template>
 <div class="v9-avatar-picker">
  <div class="v9-avatar-picker-intro"><span class="v9-avatar-preview"><CampusAvatar :avatar="selected" name="Я"/></span><div><h2>Выбери аватар</h2><p class="v4-muted">Герои Бикини Боттом для твоего профиля.</p></div></div>
  <div class="v9-avatar-options" role="group" aria-label="Аватары"><button v-for="item in campusAvatars" :key="item.id" type="button" :aria-pressed="selected===item.id" @click="selected=item.id"><img :src="campusAvatarPath(item.id)" alt=""><span>{{item.name}}</span></button></div>
  <p class="v4-muted">Изображения: Nickelodeon / NickRewind, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.</p>
  <button type="button" class="v4-link" @click="selected=''">Использовать инициалы</button>
 </div>
</template>
