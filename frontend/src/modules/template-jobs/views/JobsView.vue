<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useJobsStore } from '../store.js'

const store = useJobsStore()
const tabs = ['Overview', 'Schedule', 'Resources'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Overview')

const filtered = computed(() => store.jobs.filter((j) => j.tab === activeTab.value))

function exportCsv() {
  const rows = [['id', 'title', 'status', 'assignee', 'dueDate'], ...filtered.value.map((j) => [j.id, j.title, j.status, j.assignee, j.dueDate])]
  const csv = rows.map((r) => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `jobs-${activeTab.value}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(() => store.fetchJobs())
</script>

<template>
  <div class="jobs">
    <div class="topbar">
      <h2>Jobs</h2>
      <div class="actions">
        <button @click="store.fetchJobs">Refresh</button>
        <button @click="exportCsv">Export CSV</button>
      </div>
    </div>
    <div class="tabs">
      <button v-for="t in tabs" :key="t" :class="{ active: activeTab === t }" @click="activeTab = t">{{ t }}</button>
    </div>
    <div v-if="store.loading">Loading…</div>
    <div v-else-if="store.error" class="error">Error: {{ store.error }}</div>
    <table v-else class="job-table">
      <thead>
        <tr><th>ID</th><th>Title</th><th>Status</th><th>Assignee</th><th>Due</th><th>Resource Group</th></tr>
      </thead>
      <tbody>
        <tr v-for="j in filtered" :key="j.id">
          <td>{{ j.id }}</td>
          <td>{{ j.title }}</td>
          <td>{{ j.status }}</td>
          <td>{{ j.assignee }}</td>
          <td>{{ j.dueDate }}</td>
          <td>{{ j.resourceGroup }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style lang="scss" scoped>
.topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.actions button { margin-left: .5rem; padding: .4rem .8rem; }
.tabs { display: flex; gap: .25rem; margin-bottom: 1rem; }
.tabs button { padding: .4rem 1rem; border: 1px solid #cbd5e1; background: #fff; cursor: pointer; }
.tabs button.active { background: #4f46e5; color: #fff; border-color: #4f46e5; }
.job-table { width: 100%; border-collapse: collapse; }
.job-table th, .job-table td { padding: .5rem; border-bottom: 1px solid #e2e8f0; text-align: left; }
.error { color: #dc2626; }
</style>
