<script setup lang="ts">
import { ref } from 'vue'
import type { SceneObject } from '../store.js'

defineProps<{ object: SceneObject }>()
const emit = defineEmits<{ close: [] }>()

const tabs = ['Details', 'History', 'Actions'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Details')
</script>

<template>
  <div class="panel">
    <div class="panel-header">
      <strong>{{ object.label }}</strong>
      <button class="close" @click="emit('close')">×</button>
    </div>
    <div class="tabs">
      <button v-for="t in tabs" :key="t" :class="{ active: activeTab === t }" @click="activeTab = t">{{ t }}</button>
    </div>
    <div class="tab-content">
      <div v-if="activeTab === 'Details'">
        <p><strong>ID:</strong> {{ object.id }}</p>
        <p><strong>Type:</strong> {{ object.type }}</p>
        <p><strong>Position:</strong> {{ object.position.join(', ') }}</p>
      </div>
      <div v-else-if="activeTab === 'History'">
        <p>(Example) No history recorded for this object.</p>
      </div>
      <div v-else-if="activeTab === 'Actions'">
        <button>Inspect</button>
        <button>Pause</button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.panel {
  position: absolute; left: 0; right: 0; bottom: 0;
  background: #fff; border-top: 1px solid #cbd5e1;
  max-height: 40%; overflow: auto;
  box-shadow: 0 -4px 12px rgba(0,0,0,.08);
}
.panel-header { display: flex; justify-content: space-between; padding: .75rem 1rem; border-bottom: 1px solid #e2e8f0; }
.close { background: transparent; border: 0; font-size: 1.25rem; cursor: pointer; }
.tabs { display: flex; gap: .25rem; padding: .5rem 1rem 0; border-bottom: 1px solid #e2e8f0; }
.tabs button { padding: .4rem 1rem; border: 1px solid transparent; background: transparent; cursor: pointer; }
.tabs button.active { border-color: #cbd5e1; border-bottom-color: #fff; }
.tab-content { padding: 1rem; }
.tab-content button { margin-right: .5rem; padding: .4rem .8rem; }
</style>
