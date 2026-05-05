import { describe, it, expect } from 'vitest'
import { collectModules } from '../src/core/module-loader.js'
import type { FrontendModuleConfig } from '../src/core/types.js'

const fakeConfigA: FrontendModuleConfig = {
  name: 'a',
  route: '/a',
  view: { template: '<div>A</div>' },
  menu: { group: 'Group1', label: 'A' }
}
const fakeConfigB: FrontendModuleConfig = {
  name: 'b',
  route: '/b',
  view: { template: '<div>B</div>' },
  menu: { group: 'Group1', label: 'B' }
}
const fakeConfigC: FrontendModuleConfig = {
  name: 'c',
  route: '/c',
  view: { template: '<div>C</div>' },
  menu: { group: 'Group2', label: 'C' }
}

describe('collectModules', () => {
  it('returns the configs sorted by name', () => {
    const modules = collectModules({
      './modules/b/module.config.ts': { config: fakeConfigB },
      './modules/a/module.config.ts': { config: fakeConfigA },
      './modules/c/module.config.ts': { config: fakeConfigC }
    })
    expect(modules.map((m) => m.name)).toEqual(['a', 'b', 'c'])
  })

  it('throws when a config is missing required fields', () => {
    expect(() =>
      collectModules({ './modules/x/module.config.ts': { config: { name: 'x' } as any } })
    ).toThrow(/missing/)
  })
})
