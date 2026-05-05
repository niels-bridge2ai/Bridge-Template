import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import type { FrontendModuleConfig } from './types.js'

export function buildRouter(modules: FrontendModuleConfig[]) {
  const moduleRoutes: RouteRecordRaw[] = modules.map((m) => ({
    path: m.route,
    name: m.name,
    component: m.view
  }))

  return createRouter({
    history: createWebHistory(),
    routes: [
      { path: '/', redirect: modules[0]?.route ?? '/templates/jobs' },
      ...moduleRoutes
    ]
  })
}
