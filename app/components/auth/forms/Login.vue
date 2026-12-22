<template>
  <div class="registration">
    <div class="text">
      <h2>Войдите в аккаунт</h2>
      <p>Возвращайтесь в сообщество вашего колледжа.</p>
    </div>

    <form @submit.prevent="submit">
      <InputForm
          v-for="input in inputs"
          :key="input.name"
          v-model="form[input.name]"
          :label="input.label"
          :placeholder="input.placeholder"
          :name="input.name"
          :type="input.type"
      />

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" :disabled="pending">Войти</button>
    </form>
  </div>
</template>

<script setup lang="ts">
import InputForm from "~/components/shared/input/InputForm.vue";

type FieldName = "email" | "password";

const form = reactive({
  email: "",
  password: "",
});

const inputs: { name: FieldName; label: string; placeholder: string; type: string }[] = [
  {
    name: "email",
    label: "Электронная почта",
    placeholder: "Введите электронную почту",
    type: "email",
  },
  {
    name: "password",
    label: "Пароль",
    placeholder: "Введите пароль",
    type: "password",
  },
];

const destination = useAuthDestination();
const selectedCampus = useState<string>('selected-campus', () => '');
const campusCookie = useCookie<string | null>('ithub-view-campus', {path:'/',sameSite:'lax',maxAge:60*60*24*365});
const error = ref("");
const pending = ref(false);
const emit = defineEmits<{ reaction: [state: 'error' | 'success'] }>();

async function submit() {
  if (!form.email.trim() || !form.password) return;

  if (pending.value) return;
  pending.value = true;
  error.value = "";
  try {
    const account = await $fetch<{city:string;viewCampus?:string}>('/api/account/login', { method: 'POST', body: form });
    selectedCampus.value=account.viewCampus ?? account.city;
    campusCookie.value=selectedCampus.value;
    emit('reaction', 'success');
    await navigateTo(destination.value ?? '/', { external: true });
  } catch {
    emit('reaction', 'error');
    error.value = "Не удалось войти. Проверьте почту и пароль или попробуйте чуть позже.";
  } finally {
    pending.value = false;
  }
}
</script>

<style lang="less" scoped src="./steps/registration.less"></style>
