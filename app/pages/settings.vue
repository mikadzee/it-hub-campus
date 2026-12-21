<script setup lang="ts">
import { canModerate } from '#shared/campus-roles';
import { interestGroups, skillGroups, parseProfileOptions } from '#shared/profile-options';
const { data, refresh } = await useCampusAccount();
const selectedCampus = useState<string>('selected-campus', () => '');
const campusCookie = useCookie<string | null>('ithub-view-campus', {path:'/',sameSite:'lax'});
const account = computed(() => data.value?.account);
const avatarDialog = ref<InstanceType<typeof import('~/components/CampusProfileAvatarDialog.vue').default>>();
const section = ref('Личная информация');
const sections = computed(() => [
  'Личная информация', 'Аватар', 'Учебная информация', 'Навыки и интересы', 'Уведомления',
]);
const currentSkills = parseProfileOptions(String(account.value?.skills ?? ''), skillGroups);
const currentInterests = parseProfileOptions(String(account.value?.interests ?? ''), interestGroups);
const legacyOptions = ref(!!(currentSkills?.invalid.length || currentInterests?.invalid.length));
const form = reactive({
  name: account.value?.name ?? '', about: String(account.value?.about ?? ''), course: String(account.value?.course ?? ''),
  specialization: String(account.value?.specialization ?? ''), skills: currentSkills?.selected ?? [],
  interests: currentInterests?.selected ?? [], link: String(account.value?.link ?? ''),
  notificationSound: account.value?.notificationSound !== false,
  chatAlerts: account.value?.chatAlerts !== false,
  subscriberAlerts: account.value?.subscriberAlerts !== false,
  followAlerts: account.value?.followAlerts !== false,
  friendAlerts: typeof account.value?.friendAlerts === 'boolean' ? account.value.friendAlerts : account.value?.opportunityAlerts !== false,
  opportunityAlerts: account.value?.opportunityAlerts !== false,
  directoryVisible: account.value?.directoryVisible === true,
  shareStudyGroup: account.value?.shareStudyGroup === true,
  portfolioVisible: account.value?.portfolioVisible === true, shareFriends: account.value?.shareFriends === true, shareEvents: account.value?.shareEvents === true, shareCommunities: account.value?.shareCommunities === true,
});
const pending = ref(false);
const result = ref('');
const error = ref(false);
async function save() {
  pending.value = true; result.value = ''; error.value = false;
  try {
    const { skills, interests, ...profile } = form;
    const editingOptions = section.value === 'Навыки и интересы';
    await $fetch('/api/account/profile', { method: 'PATCH', body: editingOptions ? { ...profile, skills, interests } : profile });
    if (editingOptions) legacyOptions.value = false;
    await refresh();
    result.value = 'Изменения сохранены.';
  } catch { error.value = true; result.value = 'Не удалось сохранить изменения. Проверь введённые данные.'; }
  finally { pending.value = false; }
}
async function logout() { await $fetch('/api/account/logout',{method:'POST'}); selectedCampus.value=''; campusCookie.value=null; await navigateTo('/', { external: true }); }
useHead({ title: 'Настройки · IThub Socialnet' });
</script>
<template>
  <header class="v4-head"><h1>Настройки</h1></header>
  <div v-if="!account" class="v4-panel v4-stack"><p>Для изменения настроек нужно войти.</p><NuxtLink class="v4-link" to="/auth?next=/settings">Войти</NuxtLink></div>
  <div v-else class="v4-columns settings-columns">
    <nav class="v4-panel v4-stack" aria-label="Разделы настроек"><button v-for="item in sections" :key="item" type="button" class="v4-button" :aria-pressed="item === section" @click="section = item; result = ''">{{ item }}</button><NuxtLink v-if="canModerate(account.role)" to="/admin" class="v4-button">Панель модерации</NuxtLink></nav>
    <form class="v4-panel v4-form" @submit.prevent="save">
      <h2>{{ section }}</h2>
      <template v-if="section === 'Личная информация'">
        <label>Имя и фамилия<input v-model="form.name" required minlength="2" maxlength="100"></label>
        <label>О себе<textarea v-model="form.about" maxlength="1000" /></label>
        <label>Ссылка на портфолио<input v-model="form.link" type="url" placeholder="https://"></label>
        <p class="v4-muted">{{ account.email }}</p><CampusCheckbox v-model="form.directoryVisible">Показывать меня в поиске студентов</CampusCheckbox><CampusCheckbox v-if="form.directoryVisible" v-model="form.shareStudyGroup">Разрешить рекомендации одногруппников</CampusCheckbox><CampusCheckbox v-if="form.directoryVisible" v-model="form.portfolioVisible">Показывать портфолио, участие в проектах и достижения</CampusCheckbox><CampusCheckbox v-if="form.directoryVisible" v-model="form.shareFriends">Показывать друзей в профиле</CampusCheckbox><CampusCheckbox v-if="form.directoryVisible" v-model="form.shareEvents">Показывать мои мероприятия</CampusCheckbox><CampusCheckbox v-if="form.directoryVisible" v-model="form.shareCommunities">Показывать мои сообщества</CampusCheckbox><button type="button" class="v4-button" @click="logout">Выйти из аккаунта</button>
      </template>
      <template v-else-if="section === 'Аватар'"><div class="settings-avatar"><CampusAvatar :name="account.name" :avatar="account.avatar" /></div><button type="button" class="v4-button primary" @click="avatarDialog?.open()">Изменить аватар</button></template>
      <template v-else-if="section === 'Учебная информация'">
        <p>{{ [account.city, account.college, account.group].filter(Boolean).join(' · ') }}</p>
        <p class="v4-muted">Кампус и учебную группу подтверждает администрация.</p>
        <label>Направление<input v-model="form.specialization" maxlength="100"></label>
        <label>Курс<select v-model="form.course"><option value="">Не указан</option><option v-for="number in 5" :key="number" :value="String(number)">{{ number }}</option></select></label>
      </template>
      <template v-else-if="section === 'Навыки и интересы'">
        <CampusProfileSelect v-model="form.skills" label="Навыки" placeholder="Найти навык" :groups="skillGroups" />
        <CampusProfileSelect v-model="form.interests" label="Интересы" placeholder="Найти интерес" :groups="interestGroups" />
        <p v-if="legacyOptions" class="v4-muted">В профиле есть старые значения вне каталога. При сохранении останутся выбранные варианты.</p>
      </template>
      <template v-else>
        <CampusCheckbox v-model="form.notificationSound">Воспроизводить звук уведомлений</CampusCheckbox>
        <CampusCheckbox v-model="form.chatAlerts">Уведомления о сообщениях</CampusCheckbox>
        <CampusCheckbox v-model="form.subscriberAlerts">Уведомления о новых подписчиках</CampusCheckbox>
        <CampusCheckbox v-model="form.followAlerts">Уведомления о публикациях подписок</CampusCheckbox>
        <CampusCheckbox v-model="form.friendAlerts">Уведомления о друзьях</CampusCheckbox>
        <CampusCheckbox v-model="form.opportunityAlerts">Уведомления о возможностях</CampusCheckbox>
        <button type="button" class="v4-button" @click="previewNotificationSound">Прослушать звук</button>
      </template>
      <p v-if="result" :class="{ 'v4-error': error }" role="status">{{ result }}</p>
      <button v-if="section !== 'Аватар'" class="v4-button primary" :disabled="pending">{{ pending ? 'Сохраняем…' : 'Сохранить' }}</button>
    </form>
  </div>
  <CampusProfileAvatarDialog v-if="account" ref="avatarDialog" :name="account.name" :avatar="String(account.avatar ?? '')" @saved="refresh" />
</template>
<style scoped>
.settings-avatar { width: 84px; height: 84px; border-radius: 50%; overflow: hidden; }
@media(min-width:841px) { .settings-columns { grid-template-columns: 220px minmax(0, 1fr); } }
</style>
