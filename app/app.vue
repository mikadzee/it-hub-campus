<script setup lang="ts">
import SvgSprite from "~/components/SvgSprite.vue";
import FormModal from "~/components/shared/FormModal.vue";
import { useFormModalStore } from "~/stores/form-modal";

const modal = useFormModalStore();
const route = useRoute();

watch(() => route.fullPath, () => modal.close());
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <SvgSprite />
  <FormModal v-if="modal.name" :key="modal.name" />
</template>

<style lang="less">
@import "./assets/styles/main.less";

</style>