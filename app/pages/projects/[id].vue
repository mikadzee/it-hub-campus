<script setup lang="ts">
const route = useRoute();
</script>
<template><CampusOpportunityDetail catalog="projects" :key="String(route.params.id)" :id="String(route.params.id)" /></template>
