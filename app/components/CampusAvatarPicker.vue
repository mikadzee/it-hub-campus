<script setup lang="ts">
import {campusAvatars,campusAvatarPath} from '#shared/campus-avatars';
const selected=defineModel<string>({default:''});
</script>
<template>
 <div class="v9-avatar-picker">
  <div class="v9-avatar-picker-intro"><span class="v9-avatar-preview"><CampusAvatar :avatar="selected" name="Я"/></span><div><h2>Выбери аватар</h2><p class="v4-muted">Морские друзья для твоего профиля.</p></div></div>
  <div class="v9-avatar-options" role="group" aria-label="Аватары"><button v-for="item in campusAvatars" :key="item.id" type="button" :aria-pressed="selected===item.id" @click="selected=item.id"><img :src="campusAvatarPath(item.id)" alt=""><span>{{item.name}}</span></button></div>
  <button type="button" class="v4-link" @click="selected=''">Использовать инициалы</button>
 </div>
</template>
