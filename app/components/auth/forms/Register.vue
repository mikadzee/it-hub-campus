<template>
  <div class="registration">
    <Progressbar :step="currentStep" />

    <Account v-show="currentStep === 1" @data="nextStep"/>
    <College v-show="currentStep === 2" @data="nextStep"/>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button v-if="currentStep === 2" class="back" @click="currentStep = 1">← Назад к аккаунту</button>
  </div>
</template>

<script setup>
  import Progressbar from "~/components/auth/Progressbar.vue";
  import Account from "~/components/auth/forms/steps/Account.vue";
  import College from "~/components/auth/forms/steps/College.vue";

  const currentStep = ref(1);
  const data = reactive({});

  const error = ref("");
  const pending = ref(false);

  async function nextStep(e) {
    if(e?.type === "account") {
      Object.assign(data, e);
      return currentStep.value = 2
    }
    if(e?.type === "college") {
      if (pending.value) return;
      pending.value = true;
      error.value = "";
      try {
        await $fetch('/api/account/register', { method: 'POST', body: { ...data, ...e } });
        await refreshNuxtData('campus-account');
        await navigateTo('/profile');
      } catch (reason) {
        error.value = reason?.statusCode === 409
          ? "Этот адрес уже зарегистрирован."
          : "Не удалось создать аккаунт. Проверьте введённые данные.";
      } finally {
        pending.value = false;
      }
    };
  }
</script>