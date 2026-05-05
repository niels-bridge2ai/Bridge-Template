import type { Component } from 'vue'

export interface MenuEntry {
  group: string
  label: string
  icon?: string
}

export interface FrontendModuleConfig {
  name: string
  route: string
  view: Component
  menu: MenuEntry
}
