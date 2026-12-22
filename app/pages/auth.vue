<template>
  <div class="auth" data-campus-motion-root>
    <Wrapper />
  </div>
</template>

<script setup lang="ts">
import Wrapper from "~/components/auth/Wrapper.vue";
definePageMeta({ layout: "auth" });
</script>

<style scoped>
.auth { display: flow-root; min-height: 100dvh; background: #100b16; }
</style>
