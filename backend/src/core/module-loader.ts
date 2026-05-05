import fs from 'node:fs/promises'
import path from 'node:path'
import { Router } from 'express'

export interface BackendModuleConfig {
  name: string
  basePath: string
}

export interface LoadedModule {
  config: BackendModuleConfig
  router: Router
}

async function resolveFile(dir: string, basename: string): Promise<string | null> {
  for (const ext of ['.ts', '.js', '.mjs']) {
    const candidate = path.join(dir, `${basename}${ext}`)
    try {
      await fs.access(candidate)
      return candidate
    } catch {
      // try next
    }
  }
  return null
}

export async function loadModules(modulesDir: string): Promise<LoadedModule[]> {
  const entries = await fs.readdir(modulesDir, { withFileTypes: true })
  const loaded: LoadedModule[] = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const moduleDir = path.join(modulesDir, entry.name)
    const configPath = await resolveFile(moduleDir, 'module.config')
    const routesPath = await resolveFile(moduleDir, 'routes')
    if (!configPath || !routesPath) continue
    const configMod = await import(configPath)
    const routesMod = await import(routesPath)
    const config = configMod.config as BackendModuleConfig
    const router = routesMod.default as Router
    if (!config?.name || !config?.basePath || !router) {
      throw new Error(`Invalid module at ${moduleDir}: missing config.name/basePath or default router export`)
    }
    loaded.push({ config, router })
  }
  return loaded
}
