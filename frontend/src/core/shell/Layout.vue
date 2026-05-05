<script setup lang="ts">
import { RouterView } from 'vue-router'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import type { FrontendModuleConfig } from '../types.js'

defineProps<{ modules: FrontendModuleConfig[] }>()
</script>

<template>
  <div class="layout">
    <Header />
    <div class="body">
      <Sidebar :modules="modules" />
      <main class="content"><RouterView /></main>
    </div>
    <footer class="app-footer">Powered by Bridge2AI</footer>
  </div>
</template>

<style lang="scss" scoped>
.layout { display: flex; flex-direction: column; height: 100vh; }
.body { display: flex; flex: 1; min-height: 0; }
.content { flex: 1; overflow: auto; padding: 1.5rem; background: #f8fafc; }
.app-footer {
  height: 32px; line-height: 32px; padding: 0 1rem;
  background: #0f172a; color: #94a3b8; font-size: 12px; text-align: right;
}
</style>
