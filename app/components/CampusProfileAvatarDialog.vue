<script setup lang="ts">
const props = defineProps<{ name: string; avatar?: string }>();
const emit = defineEmits<{ saved: [] }>();
const dialog = ref<HTMLDialogElement>();
const fileInput = ref<HTMLInputElement>();
const mode = ref<'menu' | 'photo' | 'preset'>('menu');
const preset = ref('');
const image = ref('');
const x = ref(50), y = ref(50), zoom = ref(1);
const preparing = ref(false), busy = ref(false), error = ref('');
let bitmap: ImageBitmap | undefined;
let selection = 0;

function reset() {
  selection++;
  bitmap?.close();
  bitmap = undefined;
  image.value = '';
  preparing.value = false;
  x.value = y.value = 50;
  zoom.value = 1;
  mode.value = 'menu';
  error.value = '';
}
function open() {
  reset();
  preset.value = props.avatar ?? '';
  dialog.value?.showModal();
}
function render() {
  if (!bitmap) return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = 384 / Math.min(bitmap.width, bitmap.height) * zoom.value;
  const w = bitmap.width * scale, h = bitmap.height * scale;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 384, 384);
  ctx.drawImage(bitmap, (384 - w) * x.value / 100, (384 - h) * y.value / 100, w, h);
  image.value = canvas.toDataURL('image/jpeg', .88);
}
async function choose(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
    error.value = 'Выбери JPG, PNG или WebP до 8 МБ.';
    return;
  }
  reset();
  const version = selection;
  preparing.value = true;
  try {
    const next = await createImageBitmap(file);
    if (version !== selection || next.width * next.height > 35_000_000) {
      next.close();
      if (version === selection) error.value = 'Слишком большое разрешение фотографии.';
      return;
    }
    bitmap = next;
    mode.value = 'photo';
    render();
  } catch {
    if (version === selection) error.value = 'Не удалось прочитать фотографию.';
  } finally { if (version === selection) preparing.value = false; }
}
async function save(avatar?: string) {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    if (avatar !== undefined) await $fetch('/api/account/profile', { method: 'PATCH', body: { avatar } });
    else await $fetch('/api/account/avatar', { method: 'PUT', body: { image: image.value } });
    await refreshNuxtData(['campus-account', 'campus-home', 'campus-friends', 'friends-directory', 'campus-chat-list', 'campus-quick-contacts']);
    emit('saved');
    dialog.value?.close();
  } catch { error.value = 'Не удалось сохранить аватар.'; }
  finally { busy.value = false; }
}
watch([x, y, zoom], render);
onBeforeUnmount(reset);
defineExpose({ open });
</script>

<template>
  <dialog ref="dialog" class="v7-cover-dialog avatar-dialog" aria-label="Изменить аватар" @close="reset">
    <div class="v4-stack">
      <header class="v4-inline"><h2>Аватар профиля</h2><button type="button" class="v7-close" aria-label="Закрыть" :disabled="busy" @click="dialog?.close()">×</button></header>
      <input ref="fileInput" type="file" hidden accept="image/jpeg,image/png,image/webp" @change="choose">
      <template v-if="mode === 'menu'">
        <span class="avatar-dialog-preview"><CampusAvatar :name="name" :avatar="avatar" /></span>
        <button type="button" class="v4-button primary" :disabled="preparing || busy" @click="fileInput?.click()">{{ preparing ? 'Подготавливаем…' : 'Загрузить фотографию' }}</button>
        <button type="button" class="v4-button" @click="mode = 'preset'">Выбрать готовый аватар</button>
        <button v-if="avatar" type="button" class="v4-button" :disabled="busy" @click="save('')">Удалить аватар</button>
      </template>
      <template v-else-if="mode === 'preset'">
        <CampusAvatarPicker v-model="preset" />
        <button type="button" class="v4-button primary" :disabled="busy || preset === avatar" @click="save(preset)">Сохранить аватар</button>
      </template>
      <template v-else>
        <span class="avatar-dialog-preview"><img :src="image" alt="Предпросмотр кадрирования"></span>
        <label>Масштаб <input v-model.number="zoom" type="range" min="1" max="3" step=".05"></label>
        <label>Положение по горизонтали <input v-model.number="x" type="range" min="0" max="100"></label>
        <label>Положение по вертикали <input v-model.number="y" type="range" min="0" max="100"></label>
        <div class="v4-inline">
          <button type="button" class="v4-button" :disabled="preparing || busy" @click="fileInput?.click()">Выбрать другой файл</button>
          <button type="button" class="v4-button primary" :disabled="preparing || busy || !image" @click="save()">Сохранить фотографию</button>
        </div>
      </template>
      <p v-if="error" class="v4-error" role="alert">{{ error }}</p>
    </div>
  </dialog>
</template>

<style scoped>
.avatar-dialog { width: min(475px, calc(100vw - 24px)); }
.avatar-dialog header { justify-content: space-between; }
.avatar-dialog-preview { display: grid; margin: auto; overflow: hidden; width: 110px; height: 110px; border-radius: 50%; }
.avatar-dialog-preview > img { width: 100%; height: 100%; object-fit: cover; }
</style>
