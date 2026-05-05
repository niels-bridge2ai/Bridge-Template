import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Job {
  id: string
  title: string
  status: string
  tab: 'Overview' | 'Schedule' | 'Resources'
  assignee: string
  dueDate: string
  resourceGroup: string
  priority: number
}

export const useJobsStore = defineStore('jobs', () => {
  const jobs = ref<Job[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchJobs() {
    loading.value = true
    error.value = null
    try {
      const res = await fetch('/api/jobs')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      jobs.value = await res.json()
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      loading.value = false
    }
  }

  return { jobs, loading, error, fetchJobs }
})
