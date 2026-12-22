<script setup lang="ts">
import SvgSprite from "~/components/SvgSprite.vue";
import FormModal from "~/components/shared/FormModal.vue";
import { useFormModalStore } from "~/stores/form-modal";

useHead({ link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }] });
const modal = useFormModalStore();
const route = useRoute();

watch(() => route.fullPath, () => modal.close());
</script>

<template>
  <NuxtLayout>
    <span class="campus-reading-progress" aria-hidden="true"></span>
    <NuxtPage />
  </NuxtLayout>
  <SvgSprite />
  <FormModal v-if="modal.name" :key="modal.name" />
</template>

<style lang="less">
@import "./assets/styles/main.less";
@import "./assets/styles/campus-motion.less";

</style>