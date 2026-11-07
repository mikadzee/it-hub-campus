<template>
  <section class="profile">
    <header class="profile-header">
      <div class="profile-top">
        <div class="avatar"><SvgIcon icon="icon-profile" /></div>
        <div class="identity">
          <h1>Имя Фамилия</h1>
          <p>Колледж и учебная группа</p>
        </div>
        <button type="button" class="edit" @click="openForm('edit')">Редактировать профиль</button>
      </div>

      <dl class="details">
        <div v-for="detail in details" :key="detail.label">
          <dt>{{ detail.label }}</dt>
          <dd>{{ detail.value }}</dd>
        </div>
      </dl>
    </header>

    <div class="cards">
      <article v-for="card in cards" :key="card.title" class="card">
        <h2><SvgIcon :icon="card.icon" /> {{ card.title }}</h2>
        <p>{{ card.description }}</p>
        <button v-if="card.form" type="button" class="action" @click="openForm(card.form)">
          {{ card.action }} <span>→</span>
        </button>
        <NuxtLink v-else-if="card.path && router.resolve(card.path).matched.length" class="action" :to="card.path">
          {{ card.action }} <span>→</span>
        </NuxtLink>
        <button v-else type="button" class="action" disabled title="Раздел пока недоступен">
          {{ card.action }} <span>→</span>
        </button>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import SvgIcon from "~/components/shared/SvgIcon.vue";
import { useFormModalStore, type FormField } from "~/stores/form-modal";

const modal = useFormModalStore();
const router = useRouter();

const details = [
  { label: "Специализация", value: "Не указана" },
  { label: "Кафедра", value: "Не указана" },
  { label: "Город", value: "Не указан" },
  { label: "Направление обучения", value: "Не указано" },
];

type FormName = "edit" | "about" | "skills" | "achievement" | "contacts";

const forms: Record<FormName, { title: string; fields: FormField[] }> = {
  edit: {
    title: "Редактировать профиль",
    fields: [
      { name: "name", label: "Имя и фамилия", required: true },
      { name: "college", label: "Колледж" },
      { name: "group", label: "Учебная группа" },
      { name: "specialization", label: "Специализация" },
      { name: "department", label: "Кафедра" },
      { name: "city", label: "Город" },
      { name: "program", label: "Направление обучения" },
    ],
  },
  about: {
    title: "О себе",
    fields: [
      { name: "about", label: "Описание", type: "textarea", placeholder: "Расскажите о своих интересах", required: true },
    ],
  },
  skills: {
    title: "Добавить навыки",
    fields: [
      { name: "skills", label: "Навыки через запятую", placeholder: "Например, Vue, Figma, дизайн", required: true },
    ],
  },
  achievement: {
    title: "Добавить достижение",
    fields: [
      { name: "title", label: "Название", required: true },
      { name: "description", label: "Описание", type: "textarea" },
      { name: "link", label: "Ссылка на подтверждение", type: "url", placeholder: "https://" },
    ],
  },
  contacts: {
    title: "Контакты и ссылки",
    fields: [
      { name: "email", label: "Электронная почта", type: "email", placeholder: "name@example.com" },
      { name: "telegram", label: "Telegram", placeholder: "@username" },
      { name: "link", label: "Ссылка на сайт или портфолио", type: "url", placeholder: "https://" },
    ],
  },
};

const cards: { title: string; description: string; icon: string; action: string; form?: FormName; path?: string }[] = [
  { title: "О себе", description: "Расскажите, чем интересуетесь и над чем хотите работать.", icon: "icon-profile", action: "Добавить описание", form: "about" },
  { title: "Навыки", description: "Добавьте навыки, которыми готовы поделиться с командой.", icon: "icon-idea", action: "Добавить навыки", form: "skills" },
  { title: "Достижения", description: "Соберите здесь сертификаты, награды и важные результаты.", icon: "icon-trophy", action: "Добавить достижение", form: "achievement" },
  { title: "Мои проекты", description: "Пока нет проектов. Создайте свой или присоединитесь к команде.", icon: "icon-folder", action: "Найти проект", path: "/projects" },
  { title: "Мои события", description: "Здесь появятся события, на которые вы запишетесь.", icon: "icon-calendar", action: "Посмотреть события", path: "/events" },
  { title: "Контакты и ссылки", description: "Укажите, как с вами связаться и где посмотреть ваши работы.", icon: "icon-link", action: "Добавить контакты", form: "contacts" },
];

function openForm(name: FormName) {
  const { title, fields } = forms[name];
  modal.open(`profile-${name}`, title, fields);
}
</script>

<style lang="less" scoped src="./profile.less"></style>
