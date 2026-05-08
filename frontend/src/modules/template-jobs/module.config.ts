import type { FrontendModuleConfig } from '../../core/types.js'
import JobsView from './views/JobsView.vue'

export const config: FrontendModuleConfig = {
  name: 'template-jobs',
  route: '/templates/jobs',
  view: JobsView,
  menu: { group: 'Templates', label: 'Jobs (multi-tab report)', icon: '/icons/report.svg' }
}
