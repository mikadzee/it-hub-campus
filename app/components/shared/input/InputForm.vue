<template>
  <div class="field">
    <label :for="name">
      {{ label }}
    </label>

    <div class="field-control">
      <input :id="name" v-model="model" :type="type === 'password' && visible ? 'text' : type"
        :placeholder="placeholder" :name="name" :class="{ 'has-visibility-toggle': type === 'password' }" required>
      <button v-if="type === 'password'" class="show-password" type="button" :aria-controls="name"
        :aria-label="(visible ? 'Скрыть: ' : 'Показать: ') + label.toLowerCase()" @click="visible = !visible">
        <SvgIcon :icon="visible ? 'icon-eye-off' : 'icon-eye'" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';

defineProps<{
  label: string;
  placeholder: string;
  name: string;
  type?: string;
}>()

const model = defineModel();
const visible = ref(false);
</script>

<style lang="less" scoped src="./input-form.less"></style>
