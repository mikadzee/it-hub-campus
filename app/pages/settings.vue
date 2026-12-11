<script setup lang="ts">
const { data } = await useCampusAccount();
const message = ref('');
async function changeVisibility(event: Event, field: 'directoryVisible' | 'lookingForTeam' | 'shareStudyGroup') {
  try {
    await $fetch('/api/account/profile', { method: 'PATCH', body: { [field]: (event.target as HTMLInputElement).checked } });
    await refreshNuxtData('campus-account');
    message.value = 'Настройка сохранена.';
  } catch {
    (event.target as HTMLInputElement).checked = !!data.value?.account?.[field];
    message.value = 'Не удалось сохранить настройку.';
  }
}
async function logout() {
  await $fetch('/api/account/logout', { method: 'POST' });
  await refreshNuxtData('campus-account');
  await navigateTo('/auth');
}
</script>
<template>
  <div class="campus-page settings-page">
    <h1 class="campus-title">Настройки</h1>
    <div v-if="data?.account" class="campus-panel campus-list">
      <label><input type="checkbox" :checked="!!data.account.directoryVisible" @change="changeVisibility($event, 'directoryVisible')"> Показывать меня в каталоге студентов</label>
      <p class="campus-muted">В открытом профиле видны имя, город, колледж, направление, курс, интересы и навыки.</p>
      <label v-if="data.account.directoryVisible"><input type="checkbox" :checked="!!data.account.lookingForTeam" @change="changeVisibility($event, 'lookingForTeam')"> Показывать, что я ищу команду</label>
      <label v-if="data.account.directoryVisible"><input type="checkbox" :checked="!!data.account.shareStudyGroup" @change="changeVisibility($event, 'shareStudyGroup')"> Сигнализировать одногруппникам, что мы учимся вместе</label>
      <p v-if="message" role="status">{{ message }}</p>
      <p>{{ data.account.name }}</p><p class="campus-muted">{{ data.account.email }}</p>
      <NuxtLink class="campus-button" to="/profile">Редактировать профиль</NuxtLink>
      <button class="campus-button" @click="logout">Выйти из аккаунта</button>
    </div>
    <NuxtLink v-else class="campus-button" to="/auth">Войти</NuxtLink>
  </div>
</template>
