<script setup lang="ts">
const route=useRoute();
definePageMeta({alias:['/students/:id']});
</script>
<template><CampusStudentProfile :key="String(route.params.id)" :person-id="String(route.params.id)"/></template>
