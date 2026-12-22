<script setup lang="ts">
import SvgIcon from '~/components/shared/SvgIcon.vue';

defineProps<{ dock?: boolean }>();
const { data } = await useCampusAccount();
const route = useRoute();
const dialog = ref<HTMLDialogElement>();
const trigger = ref<HTMLButtonElement>();
const choices = [
  { id: 'project', path: '/projects/create', title: 'Создать проект', description: 'Покажи свою работу или найди участников в команду.', icon: 'icon-folder' },
  { id: 'idea', path: '/ideas?create=1', title: 'Начать обсуждение', description: 'Предложи идею или задай вопрос студентам.', icon: 'icon-chat' },
];
watch(() => route.fullPath, () => dialog.value?.close());
</script>

<template>
  <div class="create-menu" :class="{ 'create-menu-dock': dock }">
    <button ref="trigger" class="create-trigger" type="button" aria-haspopup="dialog" @click="dialog?.showModal()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
      <span>Создать</span>
    </button>
    <dialog ref="dialog" class="create-dialog" aria-label="Что создать" @click.self="dialog?.close()" @close="trigger?.focus({ preventScroll: true })">
      <section>
        <header><h2>Что создать?</h2><button type="button" aria-label="Закрыть" @click="dialog?.close()">×</button></header>
        <NuxtLink v-for="choice in choices" :key="choice.id" class="create-choice"
          :to="data?.account ? choice.path : { path: '/auth', query: { next: choice.id } }" @click="dialog?.close()">
          <span class="choice-icon"><SvgIcon :icon="choice.icon" aria-hidden="true" /></span>
          <span><strong>{{ choice.title }}</strong><small>{{ choice.description }}</small></span>
          <span aria-hidden="true">›</span>
        </NuxtLink>
      </section>
    </dialog>
  </div>
</template>

<style scoped lang="less">
.create-trigger { display: inline-flex; min-height: 44px; align-items: center; gap: 7px; padding: 0 12px; border: 1px solid var(--campus-border); border-radius: 9px; background: var(--campus-surface); color: var(--campus-accent); font-size: 13px; font-weight: 800; }
.create-trigger svg { width: 17px; height: 17px; }
.create-trigger:hover { border-color: var(--campus-accent); }
.create-menu-dock { justify-self: center; }
.create-menu-dock .create-trigger { display: grid; justify-items: center; align-content: center; min-height: 52px; padding: 0 4px; gap: 3px; border: 0; background: transparent; font-size: 11px; }
.create-menu-dock .create-trigger svg { box-sizing: content-box; padding: 5px 12px; width: 20px; height: 18px; border-radius: 9px; background: #315d43; color: white; }
.create-dialog {
  width: min(440px, calc(100% - 24px)); margin: auto; padding: 0; border: 1px solid var(--campus-border); border-radius: 17px;
  color: var(--campus-text); background: var(--campus-surface);
  &::backdrop { background: #161f19a0; }
  & > section { padding: 14px; }
  & header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 7px; }
  & h2 { font-size: 20px; }
  & header button { width: 44px; height: 44px; border-radius: 8px; font-size: 24px; }
  & header button:hover { background: var(--campus-bg); }
}
.create-choice {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 11px 8px;
  border-radius: 10px;
  &:hover { background: var(--campus-bg); }
  & strong, & small { display: block; }
  & small { color: var(--campus-muted); margin-top: 3px; font-size: 12px; }
}
.choice-icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 9px; background: #1f2b18; color: var(--campus-accent); }
.choice-icon svg { width: 19px; height: 19px; }
@media (max-width: 700px) {
  .create-dialog { margin: auto auto calc(10px + env(safe-area-inset-bottom)); }
}
</style>
