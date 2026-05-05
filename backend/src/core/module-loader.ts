import { Router } from 'express'

export interface BackendModuleConfig {
  name: string
  basePath: string
}

export interface LoadedModule {
  config: BackendModuleConfig
  router: Router
}

export async function loadModules(_modulesDir: string): Promise<LoadedModule[]> {
  return []
}
