<script setup lang="ts">
const route = useRoute();
</script>
<template><CampusDirectory section="ideas" :id="String(route.params.id)" /></template>
