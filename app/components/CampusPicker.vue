<script setup lang="ts">
const props=defineProps<{ locations: Record<string,Record<string,string[]>> }>();
const current=defineModel<string>({required:true});
const dialog=ref<HTMLDialogElement>(), search=ref(''), draft=ref(''), saving=ref(false), error=ref('');
const options=computed(()=>[{city:'',title:'Все кампусы',colleges:'Общий каталог'},...Object.entries(props.locations).map(([city,colleges])=>({city,title:city,colleges:Object.keys(colleges).join(' · ')}))].filter(item=>[item.title,item.colleges].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())));
function open(){draft.value=current.value;search.value='';error.value='';dialog.value?.showModal();}
function close(){if(!saving.value)dialog.value?.close();}
async function save(){
 if(saving.value)return; saving.value=true;error.value='';
 try{const response=await $fetch<{city:string}>('/api/campus/view-campus',{method:'PUT',body:{city:draft.value}});current.value=response.city;dialog.value?.close();}
 catch{error.value='Не удалось сохранить кампус. Попробуйте ещё раз.';}
 finally{saving.value=false;}
}
defineExpose({open});
</script>
<template>
 <dialog ref="dialog" class="v6-campus-dialog" aria-labelledby="campus-picker-heading" @click.self="close" @cancel.prevent="close">
  <form @submit.prevent="save">
   <header><div><h2 id="campus-picker-heading">Выберите кампус</h2><p>Выберите город, чтобы видеть актуальных студентов, события и проекты.</p></div><button type="button" class="v6-icon-button" aria-label="Закрыть" @click="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 6 12 12M18 6 6 18" stroke-linecap="round"/></svg></button></header>
   <input v-model="search" type="search" placeholder="Найти город или кампус" aria-label="Поиск кампуса">
   <div class="v6-campus-options" role="group" aria-label="Доступные кампусы">
    <button v-for="item in options" :key="item.city" type="button" :aria-pressed="draft===item.city" @click="draft=item.city">
     <span><strong>{{item.title}}</strong><small>{{item.colleges}}</small></span><svg v-if="draft===item.city" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>
    </button>
    <p v-if="!options.length" class="v4-muted">По этому запросу ничего не найдено.</p>
   </div>
   <p v-if="error" class="v4-error" role="alert">{{error}}</p>
   <footer><button type="button" class="v4-button" :disabled="saving" @click="close">Отмена</button><button type="submit" class="v4-button primary" :disabled="saving">{{saving?'Сохраняем…':'Подтвердить'}}</button></footer>
  </form>
 </dialog>
</template>
