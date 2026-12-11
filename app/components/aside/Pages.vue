<template>
  <nav class="nav" aria-label="Разделы кампуса">
    <ul class="list">
      <li v-for="page in pages" :key="page.id">
        <NuxtLink class="link-aside"
                  :to="page.path"
                  :title="page.name">
          <SvgIcon :icon="page.icon" />

          <span>
            {{ page.name }}
          </span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>


<script setup lang="ts">
import {pages} from "~/constants/navigation.ts";
import SvgIcon from "~/components/shared/SvgIcon.vue";
</script>

<style lang="less" src="./pages.less" scoped></style>