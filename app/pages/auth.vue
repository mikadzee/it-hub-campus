<template>
  <div class="auth">
    <Wrapper />
  </div>
</template>

<script setup lang="ts">
import Wrapper from "~/components/auth/Wrapper.vue";
definePageMeta({ layout: "default" });
</script>

<style lang="less" scoped src="./auth.less" />
