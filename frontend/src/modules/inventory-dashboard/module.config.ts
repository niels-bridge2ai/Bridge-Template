import type { FrontendModuleConfig } from '../../core/types.js'
import InventoryDashboardView from './views/InventoryDashboardView.vue'

export const config: FrontendModuleConfig = {
  name: 'inventory-dashboard',
  route: '/inventory/dashboard',
  view: InventoryDashboardView,
  menu: { group: 'Inventory', label: 'KPI dashboard', icon: '/icons/dashboard.svg' }
}
