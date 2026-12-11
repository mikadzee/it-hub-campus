<template>
  <dialog ref="dialog" class="form-modal" @cancel.prevent="modal.close" @click.self="modal.close">
    <form @submit.prevent="save">
      <header>
        <h2>{{ modal.title }}</h2>
        <button type="button" class="close" @click="modal.close">Закрыть</button>
      </header>

      <label v-for="field in modal.fields" :key="field.name">
        {{ field.label }}
        <textarea
            v-if="field.type === 'textarea'"
            v-model="values[field.name]"
            :name="field.name"
            :placeholder="field.placeholder"
            :required="field.required"
            rows="4"
        />
        <input
            v-else
            v-model="values[field.name]"
            :name="field.name"
            :type="field.type || 'text'"
            :placeholder="field.placeholder"
            :required="field.required"
        />
      </label>

      <p v-if="message" class="message">{{ message }}</p>
      <button type="submit" class="save">Сохранить</button>
    </form>
  </dialog>
</template>

<script setup lang="ts">
import { useFormModalStore } from "~/stores/form-modal";

const modal = useFormModalStore();
const dialog = ref<HTMLDialogElement>();
const { data } = useCampusAccount();
const values = reactive<Record<string, string>>({});
watchEffect(() => {
  const account = data.value?.account;
  for (const field of modal.fields) {
    if (!(field.name in values) && typeof account?.[field.name] === 'string') {
      values[field.name] = String(account[field.name]);
    }
  }
});
const message = ref("");

onMounted(() => dialog.value?.showModal());

async function save() {
  try {
    await $fetch('/api/account/profile', { method: 'PATCH', body: values });
    await refreshNuxtData('campus-account');
    modal.close();
  } catch {
    message.value = "Не удалось сохранить профиль. Проверьте данные и повторите попытку.";
  }
}
</script>

<style lang="less" scoped src="./form-modal.less"></style>
