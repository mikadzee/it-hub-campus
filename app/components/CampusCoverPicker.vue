<script setup lang="ts">
import {profileCovers,defaultCover} from '#shared/profile-covers';
const props=defineProps<{cover:string;customUrl?:string}>();
const emit=defineEmits<{saved:[]}>();
const dialog=ref<HTMLDialogElement>(),selected=ref(defaultCover as string),category=ref('Все'),pending=ref(false),error=ref('');
const custom=ref(''),position=ref(50);
let bitmap:ImageBitmap|undefined;
let fileRequest = 0;
const preparing = ref(false);
const categories=['Все',...new Set(profileCovers.map(c=>c.category)),'Своя'];
const choices=computed(()=>profileCovers.filter(c=>category.value==='Все'||c.category===category.value));
const preview=computed(()=>profileCovers.find(c=>c.id===selected.value));
const previewImage=computed(()=>selected.value==='custom'?custom.value||props.customUrl:preview.value?.image?'/images/profile-covers/'+preview.value.image:'');
function open(){fileRequest++;preparing.value=false;selected.value=props.cover;category.value='Все';error.value='';custom.value='';position.value=50;bitmap?.close();bitmap=undefined;dialog.value?.showModal();}
function close(){if(!pending.value){fileRequest++;preparing.value=false;dialog.value?.close();}}
function crop(){
 if(!bitmap)return;
 const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=540;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const scale=Math.max(canvas.width/bitmap.width,canvas.height/bitmap.height);
 const w=bitmap.width*scale,h=bitmap.height*scale;
 ctx.drawImage(bitmap,(canvas.width-w)/2,(canvas.height-h)*position.value/100,w,h);
 custom.value=canvas.toDataURL('image/jpeg',.84);
 selected.value='custom';
}
async function chooseFile(event:Event){
 const input=event.target as HTMLInputElement;const file=input.files?.[0];input.value='';if(!file)return;
 error.value='';
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){error.value='Выбери JPG, PNG или WebP до 8 МБ.';return;}
 const request = ++fileRequest;
 preparing.value = true;
 try {
   const decoded = await createImageBitmap(file);
   if (request !== fileRequest) { decoded.close(); return; }
   if (decoded.width < 320 || decoded.height < 120 || decoded.width * decoded.height > 35_000_000) {
     decoded.close();
     throw new Error('Unsupported image dimensions');
   }
   bitmap?.close();
   bitmap = decoded;
   crop();
 } catch { if (request === fileRequest) error.value = 'Не удалось прочитать изображение. Попробуй другое фото.'; }
 finally { if (request === fileRequest) preparing.value = false; }
}
watch(position,crop);
onBeforeUnmount(()=>{fileRequest++;bitmap?.close();});
async function save(){
 if(pending.value||preparing.value)return;
 if(selected.value==='custom'&&!custom.value){close();return;}
 pending.value=true;error.value='';
 try{await $fetch('/api/account/cover',{method:'PUT',body:{cover:selected.value,...(selected.value==='custom'?{image:custom.value}:{})}});emit('saved');dialog.value?.close();}
 catch{error.value='Не удалось сохранить обложку. Попробуй ещё раз.';}
 finally{pending.value=false;}
}
defineExpose({open});
</script>
<template>
 <dialog ref="dialog" class="v7-cover-dialog" aria-labelledby="cover-heading" @click.self="close" @cancel.prevent="close">
  <form @submit.prevent="save">
   <header><div><h2 id="cover-heading">Выбери обложку</h2><p class="v4-muted">Настроение твоего профиля</p></div><button type="button" class="v7-close" aria-label="Закрыть" @click="close">×</button></header>
   <div class="v7-cover-preview" :style="{background:preview?.color||'#302644'}"><img v-if="previewImage" :src="previewImage" alt="Предпросмотр обложки"><span>Предпросмотр</span></div>
   <nav class="v7-cover-tabs" aria-label="Категории обложек"><button v-for="item in categories" :key="item" type="button" :aria-pressed="category===item" @click="category=item">{{item}}</button></nav>
   <div v-if="category!=='Своя'" class="v7-cover-grid"><button v-for="item in choices" :key="item.id" type="button" :aria-pressed="selected===item.id" @click="selected=item.id"><span class="v7-cover-thumb" :style="{background:item.color}"><img v-if="item.image" :src="'/images/profile-covers/'+item.image" alt="" loading="lazy"><b v-if="selected===item.id">✓</b></span><span>{{item.name}}</span></button></div>
   <section v-else class="v4-stack"><label>Загрузить изображение<input type="file" accept="image/jpeg,image/png,image/webp" @change="chooseFile"></label><p class="v4-muted">JPG, PNG или WebP до 8 МБ. Сохранится обрезанная версия.</p><label v-if="custom">Вертикальное кадрирование<input v-model.number="position" type="range" min="0" max="100"></label></section>
   <p v-if="error" class="v4-error" role="alert">{{error}}</p>
   <footer><button type="button" class="v4-button" @click="close">Отмена</button><button type="submit" class="v4-button primary" :disabled="pending || preparing">{{pending?'Сохраняем…':'Сохранить обложку'}}</button></footer>
  </form>
 </dialog>
</template>
