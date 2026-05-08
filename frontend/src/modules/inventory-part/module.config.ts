import type { FrontendModuleConfig } from '../../core/types.js'
import PartTimelineView from './views/PartTimelineView.vue'

export const config: FrontendModuleConfig = {
  name: 'inventory-part',
  route: '/inventory/part',
  view: PartTimelineView,
  menu: { group: 'Inventory', label: 'Part timeline', icon: '/icons/report.svg' }
}
