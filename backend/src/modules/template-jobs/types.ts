export interface Job {
  id: string
  title: string
  status: 'queued' | 'in_progress' | 'complete' | 'blocked'
  tab: 'Overview' | 'Schedule' | 'Resources'
  assignee: string
  dueDate: string
  resourceGroup: string
  priority: number
}
