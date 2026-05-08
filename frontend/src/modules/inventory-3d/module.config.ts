import type { FrontendModuleConfig } from '../../core/types.js'
import InventoryScene from './views/InventoryScene.vue'

export const config: FrontendModuleConfig = {
  name: 'inventory-3d',
  route: '/inventory/3d',
  view: InventoryScene,
  menu: { group: 'Inventory', label: '3D inventory view', icon: '/icons/bar-3d.svg' }
}
