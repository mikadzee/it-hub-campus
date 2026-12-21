<script setup lang="ts">
import { profileAvatarPath } from '#shared/campus-avatars';
const props = defineProps<{ name: string; avatar?: unknown }>();
const source = computed(() => profileAvatarPath(props.avatar));
const failed = ref('');
const initials = computed(() => props.name.trim().split(/\s+/).slice(0,2).map(word => word[0]).join('').toUpperCase());
</script>
<template><span class="v9-avatar-art"><img v-if="source && failed !== source" :src="source" alt="" decoding="async" @error="failed = source"><span v-else>{{initials}}</span></span></template>
