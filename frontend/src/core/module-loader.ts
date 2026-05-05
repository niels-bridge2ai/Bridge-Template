import type { FrontendModuleConfig } from './types.js'

export function collectModules(
  modules: Record<string, { config?: FrontendModuleConfig }>
): FrontendModuleConfig[] {
  const out: FrontendModuleConfig[] = []
  for (const [filePath, mod] of Object.entries(modules)) {
    const config = mod.config
    if (!config) {
      throw new Error(`Module at ${filePath} did not export 'config'`)
    }
    if (!config.name || !config.route || !config.view || !config.menu) {
      throw new Error(`Module at ${filePath} is missing required fields (name/route/view/menu)`)
    }
    out.push(config)
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export function loadModulesFromGlob(): FrontendModuleConfig[] {
  const modules = import.meta.glob('../modules/*/module.config.ts', { eager: true }) as Record<
    string,
    { config?: FrontendModuleConfig }
  >
  return collectModules(modules)
}

export function groupMenu(modules: FrontendModuleConfig[]): Record<string, FrontendModuleConfig[]> {
  const groups: Record<string, FrontendModuleConfig[]> = {}
  for (const m of modules) {
    if (!groups[m.menu.group]) groups[m.menu.group] = []
    groups[m.menu.group].push(m)
  }
  return groups
}
