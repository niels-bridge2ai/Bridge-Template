<script setup lang="ts">
import { RouterView } from 'vue-router'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import type { FrontendModuleConfig } from '../types.js'

defineProps<{ modules: FrontendModuleConfig[] }>()
</script>

<template>
  <div class="layout">
    <Sidebar :modules="modules" />
    <div class="main-column">
      <Header :modules="modules" />
      <main class="content"><RouterView /></main>
    </div>
  </div>
</template>

<style scoped>
.layout {
  width: 100vw;
  height: 100vh;
  display: flex;
  overflow: hidden;
}
.main-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: var(--app-navigator-width, 60px);
  min-width: 0;
}
.content {
  flex: 1;
  overflow: auto;
  padding: 1.5rem;
  background: #f0f2f5;
}
</style>
