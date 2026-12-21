<script setup lang="ts">
const route = useRoute();
</script>
<template><div class="v4-stack"><CampusOpportunityDetail catalog="initiatives" :key="String(route.params.id)" :id="String(route.params.id)" /></div></template>
