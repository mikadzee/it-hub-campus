<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';
const props=defineProps<{ id:string; owner?:number }>();
interface CommentEntry {id:number;authorId:number;avatar?:string;name:string;body:string;createdAt:string;editedAt?:string}
interface Thread {comments:CommentEntry[];more:boolean;liked:boolean;canModerate:boolean}
const {data:session}=await useCampusAccount();
const account=computed(()=>session.value?.account);
const url='/api/campus/projects/'+encodeURIComponent(props.id);
const {data:thread,error,status,refresh}=await useFetch<Thread>(url+'/comments');
const extra=ref<CommentEntry[]>([]), more=ref(false);
watch(thread,value=>{extra.value=[];more.value=!!value?.more;},{immediate:true});
const entries=computed(()=>[...(thread.value?.comments||[]),...extra.value]);
const success=ref('');
const body=ref(''), editId=ref<number>(), editBody=ref(''), reportId=ref<number>(), reason=ref(''), busy=ref(false), message=ref('');
let requestId='';
async function perform(action:()=>Promise<unknown>){if(busy.value)return;busy.value=true;message.value='';success.value='';try{await action();await refresh();await refreshNuxtData('project-ranking');}catch(error){message.value=campusWritingError(error) ?? 'Не удалось выполнить действие. Попробуй ещё раз.';}finally{busy.value=false;}}
async function post(){if(!body.value.trim())return; requestId ||= crypto.randomUUID();await perform(async()=>{await $fetch(url+'/comments',{method:'POST',body:{body:body.value,requestId}});body.value='';requestId='';});}
function update(id:number,action:string,value?:string){return perform(async()=>{await $fetch(url+'/comments',{method:'PATCH',body:{id,action,body:value,reason:value}});editId.value=undefined;reportId.value=undefined;reason.value='';success.value=action==='report'?'Жалоба отправлена.':action==='delete'?'Комментарий удалён.':'Комментарий изменён.';});}
async function loadMore(){if(busy.value)return;busy.value=true;try{const result=await $fetch<Thread>(url+'/comments',{query:{after:entries.value.at(-1)?.id||0}});extra.value.push(...result.comments);more.value=result.more;}catch{message.value='Не удалось загрузить комментарии.';}finally{busy.value=false;}}
watch(body,()=>{if(!busy.value)requestId='';});
</script>
<template>
 <section class="v4-panel v4-stack v5-comments">
  <div class="v5-section-heading"><h2>Обсуждение проекта</h2><button v-if="account && account.id!==owner" class="v4-button" :aria-pressed="thread?.liked" :disabled="busy" @click="perform(()=> $fetch(url+'/like',{method:'PUT',body:{active:!thread?.liked}}))">{{ thread?.liked?'♥ Поддержано':'♡ Поддержать' }}</button></div>
  <p v-if="status==='pending'">Загружаем комментарии…</p><p v-else-if="error">Комментарии недоступны. <button class="v4-button" @click="refresh()">Повторить</button></p><p v-else-if="!entries.length" class="v4-muted">Начни обсуждение — поделись обратной связью.</p>
  <article v-for="comment in entries" :key="comment.id" class="v5-comment">
    <NuxtLink class="v5-person-avatar" :to="'/profile/'+comment.authorId" :aria-label="comment.name"><CampusAvatar :name="comment.name" :avatar="comment.avatar"/></NuxtLink><div class="v4-stack"><div class="v4-inline"><NuxtLink :to="'/profile/'+comment.authorId"><strong>{{comment.name}}</strong></NuxtLink><small class="v4-muted">{{campusDate(comment.createdAt)}}{{comment.editedAt?' · Изменено':''}}</small></div>
    <form v-if="editId===comment.id" class="v4-form" @submit.prevent="update(comment.id,'edit',editBody)"><textarea v-model="editBody" required maxlength="2000" aria-label="Редактировать комментарий"/><div class="v4-inline"><button class="v4-button primary" :disabled="busy">Сохранить</button><button type="button" class="v4-button" @click="editId=undefined">Отмена</button></div></form><p v-else style="white-space:pre-wrap">{{comment.body}}</p>
    <div v-if="account" class="v4-inline"><button v-if="account.id===comment.authorId" class="v4-button" @click="editId=comment.id;editBody=comment.body">Изменить</button><button v-if="account.id===comment.authorId||thread?.canModerate" class="v4-button" :disabled="busy" @click="update(comment.id,'delete')">Удалить</button><button v-if="account.id!==comment.authorId" class="v4-button" @click="reportId=comment.id;reason=''">Пожаловаться</button></div>
    <form v-if="reportId===comment.id" class="v4-form" @submit.prevent="update(comment.id,'report',reason)"><label>Причина жалобы<input v-model="reason" required maxlength="500"></label><div class="v4-inline"><button class="v4-button primary" :disabled="busy">Отправить</button><button type="button" class="v4-button" @click="reportId=undefined">Отмена</button></div></form>
    </div>
  </article>
  <button v-if="more" class="v4-button" :disabled="busy" @click="loadMore">Ещё комментарии</button>
  <p v-if="message" class="v4-error" role="alert">{{message}}</p><p v-if="success" role="status">{{success}}</p>
  <form v-if="account&&!error" class="v4-form" @submit.prevent="post"><label>Твой комментарий<textarea v-model="body" maxlength="2000" required placeholder="Поделись мнением о проекте"/></label><button class="v4-button primary" :disabled="busy||!body.trim()">Отправить</button></form>
  <NuxtLink v-else-if="!account" class="v4-link" :to="'/auth?next=/projects/'+id">Войти, чтобы написать <SvgIcon icon="icon-arrow-up-right" class="campus-link-arrow" aria-hidden="true" /></NuxtLink>
 </section>
</template>
<style scoped>
.v5-comment{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;padding:15px 0;border-bottom:1px solid var(--v4-line);overflow-wrap:anywhere}
</style>
