import type { FrontendModuleConfig } from '../../core/types.js'
import DashboardView from './views/DashboardView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-dashboard',
  route: '/templates/dashboard',
  view: DashboardView,
  menu: { group: 'Templates', label: 'Dashboard (production status)', icon: '/icons/dashboard.svg' }
}
