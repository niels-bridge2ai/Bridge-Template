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
      <div class="panel-title">
        <strong>{{ object.sampleLabel }}</strong>
        <span class="panel-meta">{{ object.date }} · {{ object.type }}</span>
      </div>
      <button class="btn btn-icon close" @click="emit('close')" title="Close">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M11.7 4.3a1 1 0 0 0-1.4 0L8 6.6 5.7 4.3a1 1 0 1 0-1.4 1.4L6.6 8l-2.3 2.3a1 1 0 1 0 1.4 1.4L8 9.4l2.3 2.3a1 1 0 0 0 1.4-1.4L9.4 8l2.3-2.3a1 1 0 0 0 0-1.4Z"/>
        </svg>
      </button>
    </div>

    <div class="tabs">
      <button
        v-for="t in tabs"
        :key="t"
        class="tab"
        :class="{ active: activeTab === t }"
        @click="activeTab = t"
      >{{ t }}</button>
    </div>

    <div class="tab-content">
      <div v-if="activeTab === 'Details'" class="details-grid">
        <div class="row"><span>ID</span><strong>{{ object.id }}</strong></div>
        <div class="row"><span>Sample</span><strong>{{ object.sampleId }}</strong></div>
        <div class="row"><span>Date</span><strong>{{ object.date }}</strong></div>
        <div class="row"><span>Type</span><strong>{{ object.type }}</strong></div>
        <div class="row"><span>Utilization</span><strong>{{ object.value }}%</strong></div>
      </div>
      <div v-else-if="activeTab === 'History'">
        <p class="empty">No history recorded for this sample.</p>
      </div>
      <div v-else-if="activeTab === 'Actions'" class="actions">
        <button class="btn btn-primary">Inspect</button>
        <button class="btn btn-outline">Pause</button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  border-top: 1px solid var(--bridge-border);
  max-height: 42%;
  overflow: auto;
  box-shadow: 0 -8px 24px rgba(16, 24, 40, 0.08);
  z-index: 10;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid var(--bridge-border);
}
.panel-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  strong { font-size: 0.95rem; color: var(--bridge-text); font-weight: 600; }
}
.panel-meta {
  font-size: 0.75rem;
  color: var(--bridge-text-muted);
  font-weight: 500;
  letter-spacing: 0.01em;
  text-transform: uppercase;
}
.close { width: 28px; height: 28px; }

.tabs {
  display: flex;
  gap: 0;
  padding: 0 20px;
  border-bottom: 1px solid var(--bridge-border);
}
.tab {
  padding: 10px 14px;
  border: none;
  background: transparent;
  color: var(--bridge-text-muted);
  font-family: var(--bridge-font);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.tab:hover { color: var(--bridge-text); }
.tab.active {
  color: var(--bridge-primary);
  border-bottom-color: var(--bridge-primary);
}

.tab-content { padding: 16px 20px 20px; }

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px 24px;
}
.row {
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
  padding: 6px 0;
  border-bottom: 1px dashed var(--bridge-border);
  span { color: var(--bridge-text-muted); }
  strong { color: var(--bridge-text); font-weight: 600; font-feature-settings: 'tnum' 1; }
}
.empty { color: var(--bridge-text-muted); font-size: 0.875rem; }
.actions { display: flex; gap: 8px; }
</style>
