<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { groupMenu } from '../module-loader.js'
import type { FrontendModuleConfig } from '../types.js'

const props = defineProps<{ modules: FrontendModuleConfig[] }>()
const groups = computed(() => groupMenu(props.modules))
</script>

<template>
  <aside class="app-sidebar">
    <nav>
      <div v-for="(items, group) in groups" :key="group" class="group">
        <div class="group-label">{{ group }}</div>
        <RouterLink v-for="item in items" :key="item.name" :to="item.route" class="entry">
          {{ item.menu.label }}
        </RouterLink>
      </div>
    </nav>
  </aside>
</template>

<style lang="scss" scoped>
.app-sidebar {
  width: 240px; padding: 1rem 0;
  background: #1e293b; color: #cbd5e1;
  border-right: 1px solid #0f172a;
  overflow-y: auto;
}
.group { margin-bottom: 1.25rem; }
.group-label {
  text-transform: uppercase; font-size: 11px; letter-spacing: .08em;
  color: #64748b; padding: 0 1rem; margin-bottom: .5rem;
}
.entry {
  display: block; padding: .5rem 1rem; color: #cbd5e1; text-decoration: none;
  &:hover { background: #334155; color: #f8fafc; }
  &.router-link-active { background: #4f46e5; color: #fff; }
}
</style>
