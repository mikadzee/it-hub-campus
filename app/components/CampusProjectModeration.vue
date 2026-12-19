<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
interface Report {id:number;reporterId:number;reason:string;createdAt:string;projectId:string;body:string;name:string}
const {data:reports,status,error,refresh}=await useFetch<Report[]>('/api/campus/moderation/reports',{default:()=>[]});
const busy=ref(false),message=ref('');
async function resolve(id:number,action:string){busy.value=true;message.value='';try{await $fetch('/api/campus/moderation/reports',{method:'PATCH',body:{id,action}});await refresh();await refreshNuxtData('project-ranking');}catch{message.value='Не удалось обработать жалобу.';}finally{busy.value=false;}}
</script>
<template><section class="v4-panel v4-stack"><h2>Жалобы на комментарии</h2><p v-if="status==='pending'">Загружаем…</p><p v-else-if="error">Не удалось загрузить. <button class="v4-button" @click="refresh()">Повторить</button></p><p v-else-if="!reports.length">Новых жалоб нет.</p><p v-if="message" class="v4-error">{{message}}</p><article v-for="r in reports" :key="r.id+'-'+r.reporterId" class="v4-panel v4-stack"><NuxtLink class="v4-link" :to="'/projects/'+r.projectId">Открыть проект <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink><strong>{{r.name}}</strong><p>{{r.body}}</p><p>Причина: {{r.reason}}</p><div class="v4-inline"><button class="v4-button" :disabled="busy" @click="resolve(r.id,'dismiss')">Отклонить жалобу</button><button class="v4-button primary" :disabled="busy" @click="resolve(r.id,'delete')">Удалить комментарий</button></div></article></section></template>
