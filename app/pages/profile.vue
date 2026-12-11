<template>
  <div v-if="!account" class="campus-panel campus-list">
    <h1 class="campus-title">Профиль</h1>
    <p>Войди, чтобы заполнить профиль и добавить навыки.</p>
    <NuxtLink class="campus-button primary" to="/auth">Войти или зарегистрироваться</NuxtLink>
  </div>
  <div v-else class="profile-page">
      <header class="profile-header">
        <div class="profile-cover" aria-hidden="true"><span>ITHub</span></div>
        <div class="profile-top">
          <div class="avatar">
            {{ account.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase() }}
          </div>
          <div class="identity">
            <h1>{{ account.name }}</h1>
            <p>{{ [account.college, account.group].filter(Boolean).join(" · ") }}</p>
          </div>
          <div class="profile-actions">
            <button type="button" class="edit" @click="openForm('edit')">Редактировать</button>
            <NuxtLink class="edit" to="/settings">Настройки</NuxtLink>
            <NuxtLink v-if="account.role === 'admin'" class="edit" to="/admin">Управление</NuxtLink>
          </div>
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
          <h2>
            <SvgIcon :icon="card.icon"/>
            {{ card.title }}
          </h2>
          <p>{{ card.form && account[card.form] || card.description }}</p>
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

  </div>
</template>

<script setup lang="ts">
import SvgIcon from "~/components/shared/SvgIcon.vue";
import {useFormModalStore, type FormField} from "~/stores/form-modal";

const modal = useFormModalStore();
const router = useRouter();

const { data } = await useCampusAccount();
const account = computed(() => data.value?.account);
const details = computed(() => [
  {label: "Специализация", value: account.value?.specialization || "Не указана"},
  {label: "Кафедра", value: account.value?.department || "Не указана"},
  {label: "Город", value: account.value?.city || "Не указан"},
  {label: "Направление обучения", value: account.value?.program || "Не указано"},
  {label: "Курс", value: account.value?.course || "Не указан"},
]);

type FormName = "edit" | "about" | "skills" | "achievement" | "contacts";

const forms: Record<FormName, { title: string; fields: FormField[] }> = {
  edit: {
    title: "Редактировать профиль",
    fields: [
      {name: "name", label: "Имя и фамилия", required: true},
      {name: "specialization", label: "Специализация"},
      {name: "department", label: "Кафедра"},
      {name: "program", label: "Направление обучения"},
      {name: "course", label: "Курс (от 1 до 5)"},
      {name: "interests", label: "Интересы через запятую"},
    ],
  },
  about: {
    title: "О себе",
    fields: [
      {name: "about", label: "Описание", type: "textarea", placeholder: "Расскажите о своих интересах", required: true},
    ],
  },
  skills: {
    title: "Добавить навыки",
    fields: [
      {name: "skills", label: "Навыки через запятую", placeholder: "Например, Vue, Figma, дизайн", required: true},
    ],
  },
  achievement: {
    title: "Добавить достижение",
    fields: [
      {name: "title", label: "Название", required: true},
      {name: "description", label: "Описание", type: "textarea"},
      {name: "link", label: "Ссылка на подтверждение", type: "url", placeholder: "https://"},
    ],
  },
  contacts: {
    title: "Контакты и ссылки",
    fields: [
      {name: "telegram", label: "Telegram", placeholder: "@username"},
      {name: "link", label: "Ссылка на сайт или портфолио", type: "url", placeholder: "https://"},
    ],
  },
};

const cards: { title: string; description: string; icon: string; action: string; form?: FormName; path?: string }[] = [
  {
    title: "О себе",
    description: "Расскажите, чем интересуетесь и над чем хотите работать.",
    icon: "icon-profile",
    action: "Добавить описание",
    form: "about"
  },
  {
    title: "Навыки",
    description: "Добавьте навыки, которыми готовы поделиться с командой.",
    icon: "icon-idea",
    action: "Добавить навыки",
    form: "skills"
  },
  {
    title: "Мои проекты",
    description: "Пока нет проектов. Создайте свой или присоединитесь к команде.",
    icon: "icon-folder",
    action: "Найти проект",
    path: "/projects"
  },
  {
    title: "Мои события",
    description: "Здесь появятся события, на которые вы запишетесь.",
    icon: "icon-calendar",
    action: "Посмотреть события",
    path: "/events"
  },
  {
    title: "Контакты и ссылки",
    description: "Укажите, как с вами связаться и где посмотреть ваши работы.",
    icon: "icon-link",
    action: "Добавить контакты",
    form: "contacts"
  },
];

function openForm(name: FormName) {
  const {title, fields} = forms[name];
  modal.open(`profile-${name}`, title, fields);
}
</script>

<style lang="less" scoped src="./profile.less"></style>
