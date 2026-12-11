<script setup lang="ts">
const route = useRoute();
</script>
<template><CampusDirectory section="students" :id="String(route.params.id)" /></template>
