<script setup lang="ts">
import Account from '~/components/auth/forms/steps/Account.vue';
import { interestGroups, skillGroups } from '#shared/profile-options';
const destination = useAuthDestination();
const selectedCampus = useState<string>('selected-campus', () => '');
const campusCookie = useCookie<string | null>('ithub-view-campus', {path:'/',sameSite:'lax',maxAge:60*60*24*365});
const step = ref(1);
const passwords = ref<{ name: string; email: string; password: string }>();
const form = reactive({ city: '', college: '', direction: '', course: '', group: '', interests: [] as string[], skills: [] as string[], directoryVisible: true, avatar: '' });
type Group = { city: string; college: string; name: string; direction: string | null; course: string | null };
const { data, status, error: locationError, refresh } = await useFetch<Group[]>('/api/campus/academic', { default: () => [] });
const unique = (values: Array<string | null>) => [...new Set(values.filter(Boolean))] as string[];
const cities = computed(() => unique(data.value.map(item => item.city)));
const byCity = computed(() => data.value.filter(item => item.city === form.city));
const colleges = computed(() => unique(byCity.value.map(item => item.college)));
const byCollege = computed(() => byCity.value.filter(item => item.college === form.college));
const directions = computed(() => unique(byCollege.value.map(item => item.direction)));
const byDirection = computed(() => byCollege.value.filter(item => !form.direction || item.direction === form.direction));
const courses = computed(() => unique(byDirection.value.map(item => item.course)));
const groups = computed(() => byDirection.value.filter(item => !form.course || item.course === form.course));
const error = ref('');
const pending = ref(false);
const emit = defineEmits<{ reaction: [state: 'error' | 'success'] }>();
const photo = ref('');
const photoError = ref('');
const preparingPhoto = ref(false);
let photoSelection = 0;
async function choosePhoto(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  photoError.value = '';
  const selection = ++photoSelection;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    photoError.value = 'Выбери JPG, PNG или WebP до 8 МБ.'; return;
  }
  preparingPhoto.value = true;
  try {
    const bitmap = await createImageBitmap(file);
    if (selection !== photoSelection) { bitmap.close(); return; }
    if (bitmap.width * bitmap.height > 35_000_000) { bitmap.close(); throw new Error(); }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 384;
    const ctx = canvas.getContext('2d');
    if (!ctx) { bitmap.close(); throw new Error(); }
    const side = Math.min(bitmap.width, bitmap.height);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 384, 384);
    ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 384, 384);
    bitmap.close(); photo.value = canvas.toDataURL('image/jpeg', .88); form.avatar = '';
  } catch { if (selection === photoSelection) photoError.value = 'Не удалось прочитать фотографию. Выбери другой файл.'; }
  finally { if (selection === photoSelection) preparingPhoto.value = false; }
}
function first(value: { name: string; email: string; password: string }) {
  passwords.value = { name: value.name, email: value.email, password: value.password };
  step.value = 2;
}
async function submit() {
  if (!passwords.value || !form.group || pending.value) return;
  pending.value = true; error.value = '';
  try {
    await $fetch('/api/account/register', { method: 'POST', body: { ...passwords.value, ...form, avatarImage: photo.value || undefined } });
    selectedCampus.value=form.city;
    campusCookie.value=form.city;
    emit('reaction', 'success');
    await navigateTo(destination.value ?? '/profile', { external: true });
  } catch (failure) {
    emit('reaction', 'error');
    error.value = (failure as { statusCode?: number }).statusCode === 409
      ? 'Этот адрес уже зарегистрирован.' : 'Не удалось создать аккаунт. Проверьте данные.';
  } finally { pending.value = false; }
}
</script>
<template>
  <div class="v4-stack">
    <p class="v4-muted">Шаг {{ step }} из 5 · {{ ['Аккаунт','Учебная группа','Интересы и навыки','Аватар','Подтверждение'][step - 1] }}</p>
    <progress :value="step" max="5" :aria-label="'Шаг ' + step + ' из 5'" />
    <Account v-show="step === 1" @data="first" @reaction="emit('reaction', $event)" />
    <form v-if="step === 2" class="v4-form" @submit.prevent="step = 3">
      <h2>Учебная информация</h2>
      <p v-if="status === 'pending'">Загружаем справочник…</p>
      <p v-else-if="locationError" role="alert">Справочник недоступен. <button class="v4-button" type="button" @click="refresh()">Повторить</button></p>
      <p v-else-if="!cities.length">Учебные группы ещё не добавлены. Обратись к администратору кампуса.</p>
      <template v-else>
        <label>Город<select v-model="form.city" required @change="form.college = ''; form.direction = ''; form.course = ''; form.group = ''"><option value="">Выбери город</option><option v-for="city in cities" :key="city">{{ city }}</option></select></label>
        <label>Колледж<select v-model="form.college" required :disabled="!form.city" @change="form.direction = ''; form.course = ''; form.group = ''"><option value="">Выбери колледж</option><option v-for="college in colleges" :key="college">{{ college }}</option></select></label>
        <label v-if="directions.length">Направление<select v-model="form.direction" @change="form.course = ''; form.group = ''"><option value="">Все направления</option><option v-for="direction in directions" :key="direction">{{ direction }}</option></select></label>
        <label v-if="courses.length">Курс<select v-model="form.course" @change="form.group = ''"><option value="">Все курсы</option><option v-for="course in courses" :key="course">{{ course }}</option></select></label>
        <label>Учебная группа<select v-model="form.group" required :disabled="!form.college"><option value="">Выбери группу</option><option v-for="group in groups" :key="group.name">{{ group.name }}</option></select></label>
      </template>
      <button class="v4-button primary" :disabled="!form.group">Продолжить</button>
    </form>
    <form v-if="step === 3" class="v4-form" @submit.prevent="step = 4">
      <h2>Интересы и навыки</h2><p class="v4-muted">Их можно добавить или изменить позже в профиле.</p>
      <CampusProfileSelect v-model="form.interests" label="Интересы" placeholder="Например, спорт или музыка" :groups="interestGroups" />
      <CampusProfileSelect v-model="form.skills" label="Навыки" placeholder="Например, JavaScript или Figma" :groups="skillGroups" />
      <CampusCheckbox v-model="form.directoryVisible">Разрешить студентам находить мой профиль</CampusCheckbox>
      <button class="v4-button primary">Продолжить</button>
    </form>
    <form v-if="step === 4" class="v4-form" @submit.prevent="step = 5">
      <CampusAvatarPicker v-model="form.avatar" @update:model-value="photoSelection++; photo = ''; preparingPhoto = false" />
      <h2>Или загрузи свою фотографию</h2>
      <p class="v4-muted">Загрузи фотографию или добавь её позже в настройках.</p>
      <img v-if="photo" :src="photo" alt="Предпросмотр фотографии профиля" class="registration-photo">
      <label>Выбрать фотографию<input type="file" accept="image/jpeg,image/png,image/webp" @change="choosePhoto"></label>
      <p v-if="photoError" class="v4-error" role="alert">{{ photoError }}</p>
      <button v-if="photo" type="button" class="v4-button" @click="photoSelection++; photo = ''; preparingPhoto = false">Удалить фотографию</button>
      <button class="v4-button primary" :disabled="preparingPhoto">{{ preparingPhoto ? 'Подготавливаем фото…' : 'Продолжить' }}</button>
    </form>
    <form v-if="step === 5" class="v4-form" @submit.prevent="submit">
      <h2>Подтверди данные</h2><p>{{ passwords?.name }} · {{ passwords?.email }}</p><p>{{ form.city }} · {{ form.college }} · {{ form.group }}</p>
      <button class="v4-button primary" :disabled="pending">{{ pending ? 'Создаём аккаунт…' : 'Создать аккаунт' }}</button>
    </form>
    <p v-if="error" class="v4-error" role="alert">{{ error }}</p>
    <button v-if="step > 1" type="button" class="v4-button" :disabled="pending" @click="step--; error = ''">Назад</button>
  </div>
</template>
<style scoped>
.registration-photo { width: 120px; height: 120px; object-fit: cover; border-radius: 50%; }
</style>
