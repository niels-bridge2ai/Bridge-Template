<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import type { FrontendModuleConfig } from '../types.js'

const props = defineProps<{ modules: FrontendModuleConfig[] }>()
const route = useRoute()

const currentModule = computed(() =>
  props.modules.find((m) => m.route === route.path) ?? null
)
</script>

<template>
  <div class="top-bar">
    <div class="left-section">
      <img
        v-if="currentModule"
        :src="currentModule.menu.icon ?? '/icons/tiles.svg'"
        :alt="currentModule.menu.label"
        class="app-icon"
      />
      <span v-if="currentModule" class="app-title">{{ currentModule.menu.label }}</span>
    </div>
  </div>
</template>

<style scoped>
.top-bar {
  height: var(--global-header-height, 60px);
  background-color: #5e6977;
  width: 100%;
  display: flex;
  align-items: center;
  padding: 0;
  position: relative;
}

.left-section {
  display: flex;
  align-items: center;
}

.app-icon {
  height: 30px;
  width: 30px;
  margin-left: 80px;
  filter: brightness(0) saturate(100%) invert(100%);
}

.app-title {
  font-size: 1.2em;
  color: #dce3ee;
  margin-left: 10px;
  font-weight: bold;
}
</style>
