<script setup lang="ts">
import { matchesProfileOption, profileOptionsMaxLength, type ProfileOptionGroup } from '#shared/profile-options';

const props = defineProps<{
  label: string;
  placeholder: string;
  groups: ProfileOptionGroup[];
}>();
const model = defineModel<string[]>({ required: true });
const id = useId();
const root = ref<HTMLElement>();
const input = ref<HTMLInputElement>();
const search = ref('');
const opened = ref(false);
const activeIndex = ref(-1);
const notice = ref('');

const optionIndexes = computed(() => new Map(props.groups.flatMap(group => group.options).map((option, index) => [option, index])));
const count = computed(() => optionIndexes.value.size);
const countLabel = computed(() => count.value + ' ' + ({ one: 'вариант', few: 'варианта', many: 'вариантов', other: 'варианта', zero: 'вариантов', two: 'варианта' })[new Intl.PluralRules('ru').select(count.value)]);
const results = computed(() => props.groups.map(group => ({
  label: group.label,
  options: group.options.filter(option => matchesProfileOption(option, search.value)),
})).filter(group => group.options.length));
const flatOptions = computed(() => results.value.flatMap(group => group.options));
const activeOptionId = computed(() => opened.value && activeIndex.value >= 0
  ? optionId(flatOptions.value[activeIndex.value]!) : undefined);

function optionId(option: string) {
  return id + '-option-' + optionIndexes.value.get(option);
}
function close() {
  opened.value = false;
  activeIndex.value = -1;
  search.value = '';
}
function focusSearch() {
  opened.value = true;
  input.value?.focus();
}
function finish() {
  input.value?.focus();
  close();
}
function toggleDropdown() {
  if (opened.value) close();
  else focusSearch();
}
function remove(option: string) {
  model.value = model.value.filter(value => value !== option);
  notice.value = '';
}
function choose(option: string) {
  if (model.value.includes(option)) {
    remove(option);
  } else {
    const next = [...model.value, option];
    if (next.join(', ').length > profileOptionsMaxLength) {
      notice.value = 'Достигнут лимит. Удали один из выбранных вариантов.';
      return;
    }
    model.value = next;
  }
  notice.value = '';
  search.value = '';
  input.value?.focus();
}
function changeActive(direction: number) {
  opened.value = true;
  const length = flatOptions.value.length;
  if (!length) return;
  activeIndex.value = activeIndex.value < 0
    ? direction > 0 ? 0 : length - 1
    : (activeIndex.value + direction + length) % length;
  nextTick(() => root.value?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }));
}
function confirmSelection() {
  if (!opened.value) {
    focusSearch();
    return;
  }
  const option = flatOptions.value[activeIndex.value >= 0 ? activeIndex.value : 0];
  if (option) choose(option);
}
function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && !root.value?.contains(event.relatedTarget)) close();
}
function onOutsidePointer(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) close();
}
watch(search, () => { activeIndex.value = -1; });
onMounted(() => document.addEventListener('pointerdown', onOutsidePointer));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onOutsidePointer));
</script>

<template>
  <div ref="root" class="profile-select" @focusout="onFocusOut">
    <div class="profile-select__heading">
      <label :for="id">{{ label }}</label>
      <span>{{ model.length ? 'Выбрано: ' + model.length : countLabel }}</span>
    </div>
    <div v-if="model.length" class="profile-select__chips" aria-label="Выбранные варианты">
      <button v-for="option in model" :key="option" type="button" class="profile-select__chip"
        :aria-label="'Удалить ' + option" @click="remove(option)">
        {{ option }}
        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m5 5 6 6m0-6-6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>
      </button>
    </div>
    <div class="profile-select__field" :class="{ 'is-open': opened }">
      <svg class="profile-select__search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" stroke-width="1.7"/>
        <path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      </svg>
      <input :id="id" ref="input" v-model="search" type="text" role="combobox" autocomplete="off"
        :placeholder="placeholder" :aria-expanded="opened" :aria-controls="opened ? id + '-list' : undefined" aria-autocomplete="list"
        :aria-activedescendant="activeOptionId" @focus="opened = true" @input="opened = true"
        @keydown.down.prevent="changeActive(1)" @keydown.up.prevent="changeActive(-1)"
        @keydown.enter.prevent="confirmSelection" @keydown.esc.stop.prevent="close">
      <button class="profile-select__toggle" type="button" :aria-label="opened ? 'Закрыть список' : 'Открыть список'"
        :aria-controls="id + '-list'" :aria-expanded="opened" @mousedown.prevent @click="toggleDropdown">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 7.5 5 5 5-5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
    <Transition name="profile-select">
      <div v-if="opened" class="profile-select__dropdown">
        <div class="profile-select__summary">
          <span>{{ search.trim() ? 'Найдено: ' + flatOptions.length : 'Выбери один или несколько вариантов' }}</span>
          <button type="button" @click="finish">Готово</button>
        </div>
        <div :id="id + '-list'" class="profile-select__list" role="listbox" aria-multiselectable="true" :aria-label="label">
          <div v-for="group in results" :key="group.label" class="profile-select__group" role="group" :aria-label="group.label">
            <div class="profile-select__category">{{ group.label }}</div>
            <button v-for="option in group.options" :id="optionId(option)" :key="option" type="button"
              class="profile-select__option" role="option" tabindex="-1"
              :aria-selected="model.includes(option)" :aria-current="flatOptions[activeIndex] === option ? 'true' : undefined"
              @mousedown.prevent @click="choose(option)">
              <span>{{ option }}</span>
              <svg v-if="model.includes(option)" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4.5 10 3.5 3.5 7.5-7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
          </div>
          <div v-if="!flatOptions.length" class="profile-select__empty" role="status">
            <strong>Ничего не найдено</strong>
            <span>Попробуй другой запрос.</span>
          </div>
        </div>
      </div>
    </Transition>
    <p v-if="notice" class="v4-error" role="status">{{ notice }}</p>
  </div>
</template>

<style>
.profile-select { position:relative;display:grid;gap:8px;min-width:0; }
.profile-select__heading { display:flex;align-items:center;justify-content:space-between;gap:8px; }
.profile-select__heading label { font-size:14px;font-weight:650; }
.profile-select__heading span { font-size:12px;color:var(--v4-muted);white-space:nowrap; }
.profile-select__chips { display:flex;flex-wrap:wrap;gap:6px; }
.profile-select__chip { display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:4px 8px 4px 10px;border:1px solid #46295c;border-radius:7px;background:#22132b;color:#d8a6f2;font-size:13px;font-weight:600;cursor:pointer; }
.profile-select__chip svg { width:16px;height:16px; }
.profile-select__chip:hover { background:#24152f; }
.profile-select__field { display:flex;align-items:center;gap:8px;min-height:46px;padding:0 10px 0 13px;border:1px solid var(--v4-line);border-radius:10px;background:#1c1520;transition:border-color .15s,box-shadow .15s; }
.profile-select__field.is-open { border-color:var(--v4-primary);box-shadow:0 0 0 3px #8e00c410; }
.profile-select__search-icon { width:19px;height:19px;color:var(--v4-muted);flex:none; }
.v4-auth-form .profile-select__field input,.v4-shell .profile-select .profile-select__field input { flex:1;width:100%;min-width:0;min-height:44px;padding:0;border:0;border-radius:0;background:transparent;outline:none;box-shadow:none;font-size:14px; }
.profile-select__field input:focus-visible { outline:none !important; }
.profile-select__toggle { display:grid;place-items:center;flex:none;width:32px;height:40px;color:var(--v4-muted);cursor:pointer; }
.profile-select__toggle svg { width:20px;height:20px;transition:transform .15s; }
.is-open .profile-select__toggle svg { transform:rotate(180deg); }
.profile-select__dropdown { position:absolute;z-index:25;top:calc(100% + 6px);left:0;right:0;overflow:hidden;border:1px solid var(--v4-line);border-radius:12px;background:#1c1520;box-shadow:0 10px 30px #30214522; }
.profile-select__summary { display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:1px solid var(--v4-line);color:var(--v4-muted);font-size:12px; }
.profile-select__summary button { min-height:32px;padding:0 5px;color:var(--v4-primary);font-weight:700;cursor:pointer; }
.profile-select__list { max-height:min(260px,35vh);overflow-y:auto;overscroll-behavior:contain;padding:5px;-webkit-overflow-scrolling:touch; }
.profile-select__category { padding:9px 10px 5px;color:var(--v4-muted);font-size:11px;font-weight:700;letter-spacing:.015em; }
.profile-select__option { display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:40px;padding:8px 10px;border-radius:7px;text-align:left;color:var(--v4-ink);font-size:14px;cursor:pointer; }
.profile-select__option:hover,.profile-select__option[aria-current="true"] { background:#1e1528; }
.profile-select__option[aria-selected="true"] { color:#d9a3f1;background:#22132b;font-weight:650; }
.profile-select__option svg { width:19px;height:19px;flex:none; }
.profile-select__empty { display:grid;gap:4px;padding:24px 12px;text-align:center;color:var(--v4-muted);font-size:13px; }
.profile-select__empty strong { color:var(--v4-ink); }
.profile-select-enter-active,.profile-select-leave-active { transition:opacity .15s,transform .15s; }
.profile-select-leave-active { pointer-events:none; }
.profile-select-enter-from,.profile-select-leave-to { opacity:0;transform:translateY(-4px); }
@media (max-width:720px) { .profile-select__option { min-height:44px; } .profile-select__list { max-height:220px; } }
@media (prefers-reduced-motion:reduce) { .profile-select *,.profile-select-enter-active,.profile-select-leave-active { transition:none; } }
</style>
