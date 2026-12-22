<script setup lang="ts">
const checked = defineModel<boolean>({ required: true });
</script>
<template>
  <label class="campus-checkbox">
    <input v-model="checked" type="checkbox">
    <span class="campus-checkbox__mark" aria-hidden="true">
      <CampusGlyph name="check" />
    </span>
    <span><slot /></span>
  </label>
</template>
<style>
label.campus-checkbox { position:relative;display:flex;align-items:center;gap:12px;min-height:44px;cursor:pointer;font-size:14px;line-height:1.45; }
.campus-checkbox input[type=checkbox] { position:absolute;width:20px;height:20px;min-height:0;padding:0;margin:0;opacity:0; }
.campus-checkbox__mark { display:grid;place-items:center;width:20px;height:20px;flex:0 0 20px;border:1.5px solid #553d66;border-radius:5px;background:#1c1520;color:#fff;transition:background .15s,border-color .15s; }
.campus-checkbox__mark svg { width:14px;height:14px;opacity:0;scale:.7;transition:opacity 140ms,scale 180ms; }
.campus-checkbox input:checked + .campus-checkbox__mark { background:var(--v4-primary);border-color:var(--v4-primary); }
.campus-checkbox input:checked + .campus-checkbox__mark svg { opacity:1;scale:1; }
.campus-checkbox input:focus-visible + .campus-checkbox__mark { outline:2px solid var(--v4-primary);outline-offset:3px; }
.campus-checkbox:hover .campus-checkbox__mark { border-color:var(--v4-primary); }
@media(prefers-reduced-motion:reduce) { .campus-checkbox__mark, .campus-checkbox__mark svg { transition:none; } }
</style>
