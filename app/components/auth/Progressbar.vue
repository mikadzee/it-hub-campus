<script setup lang="ts">
defineProps<{ step: number }>();
const steps = ['Аккаунт', 'Колледж'];
</script>

<template>
  <ol class="progress-bar" aria-label="Шаги регистрации">
    <li v-for="(label, index) in steps" :key="label" class="step" :class="{ 'is-done': step > index + 1 }"
      :aria-current="step === index + 1 ? 'step' : undefined">
      <span class="step-number">{{ index + 1 }}</span>
      {{ label }}
    </li>
  </ol>
</template>

<style lang="less" src="./progressbar.less" scoped></style>
