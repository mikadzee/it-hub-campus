<script setup lang="ts">
const route = useRoute();
</script>
<template><CampusDirectory section="projects" :id="String(route.params.id)" /></template>
