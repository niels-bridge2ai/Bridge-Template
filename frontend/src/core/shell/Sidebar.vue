<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { groupMenu } from '../module-loader.js'
import type { FrontendModuleConfig } from '../types.js'

const props = defineProps<{ modules: FrontendModuleConfig[] }>()
const router = useRouter()

interface RailItem {
  type: 'single' | 'group'
  key: string
  label: string
  icon: string
  module?: FrontendModuleConfig
  children?: FrontendModuleConfig[]
}

const railItems = computed<RailItem[]>(() => {
  const groups = groupMenu(props.modules)
  const items: RailItem[] = []
  for (const [groupName, mods] of Object.entries(groups)) {
    if (mods.length === 1) {
      items.push({
        type: 'single',
        key: mods[0].name,
        label: mods[0].menu.label,
        icon: mods[0].menu.icon ?? '/icons/tiles.svg',
        module: mods[0]
      })
    } else {
      items.push({
        type: 'group',
        key: `group:${groupName}`,
        label: groupName,
        icon: '/icons/tiles.svg',
        children: mods
      })
    }
  }
  return items
})

const currentPath = computed(() => router.currentRoute.value.path)

function isItemActive(item: RailItem): boolean {
  if (item.type === 'single') return currentPath.value === item.module!.route
  return item.children!.some((c) => currentPath.value === c.route)
}

interface FlyoutState {
  groupKey: string
  label: string
  children: FrontendModuleConfig[]
  top: number
}
const flyoutState = ref<FlyoutState | null>(null)

const flyoutPositionStyle = computed(() => {
  if (!flyoutState.value) return {}
  const estimatedHeight = 60 + flyoutState.value.children.length * 36
  const maxTop = window.innerHeight - estimatedHeight - 8
  const clampedTop = Math.min(flyoutState.value.top, Math.max(0, maxTop))
  return { top: `${clampedTop}px`, left: '60px' }
})

function handleGroupClick(item: RailItem, event: MouseEvent) {
  clearTooltipTimer()
  tooltipState.value = null
  if (flyoutState.value?.groupKey === item.key) {
    closeFlyout()
    return
  }
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  flyoutState.value = {
    groupKey: item.key,
    label: item.label,
    children: item.children!,
    top: rect.top
  }
}

function handleSingleClick() {
  clearTooltipTimer()
  tooltipState.value = null
  closeFlyout()
}

function closeFlyout() {
  flyoutState.value = null
}

interface TooltipState {
  label: string
  top: number
}
const tooltipState = ref<TooltipState | null>(null)
let tooltipTimer: ReturnType<typeof setTimeout> | null = null

function clearTooltipTimer() {
  if (tooltipTimer !== null) {
    clearTimeout(tooltipTimer)
    tooltipTimer = null
  }
}

function handleMouseEnter(item: RailItem, event: MouseEvent) {
  if (item.type === 'group' && flyoutState.value?.groupKey === item.key) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const top = rect.top + rect.height / 2
  clearTooltipTimer()
  tooltipTimer = setTimeout(() => {
    tooltipState.value = { label: item.label, top }
  }, 300)
}

function handleMouseLeave() {
  clearTooltipTimer()
  tooltipState.value = null
}

const tooltipPositionStyle = computed(() => {
  if (!tooltipState.value) return {}
  return {
    top: `${tooltipState.value.top}px`,
    left: '68px',
    transform: 'translateY(-50%)'
  }
})

onBeforeUnmount(() => clearTooltipTimer())
</script>

<template>
  <nav class="global-sidebar">
    <div class="company-logo-section">
      <div class="company-logo-wrapper">
        <img src="/branding/logo.webp" alt="Bridge2AI" class="company-logo" />
      </div>
    </div>

    <div class="icon-rail">
      <template v-for="item in railItems" :key="item.key">
        <RouterLink
          v-if="item.type === 'single'"
          :to="item.module!.route"
          class="rail-item"
          :class="{ active: isItemActive(item) }"
          @click="handleSingleClick"
          @mouseenter="handleMouseEnter(item, $event)"
          @mouseleave="handleMouseLeave"
        >
          <div v-if="isItemActive(item)" class="indicator-bar"></div>
          <img :src="item.icon" :alt="item.label" class="rail-icon" />
        </RouterLink>

        <div
          v-else
          class="rail-item"
          :class="{ active: isItemActive(item) }"
          @click="handleGroupClick(item, $event)"
          @mouseenter="handleMouseEnter(item, $event)"
          @mouseleave="handleMouseLeave"
        >
          <div v-if="isItemActive(item)" class="indicator-bar"></div>
          <img :src="item.icon" :alt="item.label" class="rail-icon" />
        </div>
      </template>
    </div>

    <Teleport to="body">
      <div v-if="flyoutState !== null" class="flyout-backdrop" @click="closeFlyout"></div>
      <div v-if="flyoutState !== null" class="flyout-panel" :style="flyoutPositionStyle">
        <div class="flyout-header">{{ flyoutState.label }}</div>
        <RouterLink
          v-for="child in flyoutState.children"
          :key="child.name"
          :to="child.route"
          class="flyout-item"
          :class="{ active: currentPath === child.route }"
          @click="closeFlyout"
        >
          {{ child.menu.label }}
        </RouterLink>
      </div>
      <div v-if="tooltipState !== null" class="sidebar-tooltip" :style="tooltipPositionStyle">
        {{ tooltipState.label }}
      </div>
    </Teleport>
  </nav>
</template>

<style scoped>
.global-sidebar {
  width: var(--app-navigator-width, 60px);
  background-color: #5e6977;
  color: white;
  height: 100vh;
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  z-index: 100;
}

.company-logo-section {
  width: 100%;
  height: var(--global-header-height, 60px);
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #5e6977;
  flex-shrink: 0;
}

.company-logo-wrapper {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 5px;
}

.company-logo {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  opacity: 0.9;
}

.icon-rail {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.rail-item {
  width: 100%;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  transition: background-color 0.2s ease;
  text-decoration: none;
}

.rail-item:hover {
  background-color: #4a5460;
}

.rail-item.active {
  background-color: rgba(49, 130, 206, 0.12);
}

.indicator-bar {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 32px;
  background-color: #3182ce;
  border-radius: 0 2px 2px 0;
}

.rail-icon {
  width: 24px;
  height: 24px;
  filter: brightness(0) saturate(100%) invert(100%);
}

.flyout-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 199;
}

.flyout-panel {
  position: fixed;
  width: 200px;
  background-color: #4a5568;
  z-index: 200;
  border-radius: 0 6px 6px 0;
  padding: 8px 0;
  box-shadow: 2px 2px 8px rgba(0, 0, 0, 0.3);
}

.flyout-header {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #a0aec0;
  padding: 8px 12px 6px;
}

.flyout-item {
  font-size: 13px;
  padding: 8px 12px;
  border-radius: 6px;
  color: #cbd5e0;
  cursor: pointer;
  margin: 0 4px;
  transition: background-color 0.15s ease;
  display: block;
  text-decoration: none;
}

.flyout-item:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.flyout-item.active {
  background-color: #3182ce;
  color: white;
}

.sidebar-tooltip {
  position: fixed;
  background-color: #1a202c;
  color: white;
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 4px;
  z-index: 300;
  white-space: nowrap;
  pointer-events: none;
}
</style>
