<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useJobsStore } from '../store.js'

const store = useJobsStore()
const tabs = ['Overview', 'Schedule', 'Resources'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Overview')

const filtered = computed(() => store.jobs.filter((j) => j.tab === activeTab.value))

const tabCounts = computed(() => {
  const counts: Record<Tab, number> = { Overview: 0, Schedule: 0, Resources: 0 }
  for (const j of store.jobs) counts[j.tab as Tab] = (counts[j.tab as Tab] ?? 0) + 1
  return counts
})

function statusClass(s: string) {
  const v = s.toLowerCase()
  if (v.includes('done') || v.includes('complete')) return 'is-done'
  if (v.includes('progress') || v.includes('run')) return 'is-running'
  if (v.includes('block') || v.includes('error') || v.includes('fail')) return 'is-error'
  if (v.includes('queue') || v.includes('pend') || v.includes('wait')) return 'is-pending'
  return ''
}

function exportCsv() {
  const rows = [
    ['id', 'title', 'status', 'assignee', 'dueDate', 'resourceGroup'],
    ...filtered.value.map((j) => [j.id, j.title, j.status, j.assignee, j.dueDate, j.resourceGroup])
  ]
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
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
    <header class="topbar">
      <div class="title-block">
        <h2>Jobs</h2>
        <p class="subtitle">Multi-tab report · {{ store.jobs.length }} total</p>
      </div>
      <div class="actions">
        <button class="btn btn-outline" @click="store.fetchJobs" :disabled="store.loading">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8a6 6 0 1 1-1.76-4.24"/>
            <polyline points="14 2 14 6 10 6"/>
          </svg>
          Refresh
        </button>
        <button class="btn btn-primary" @click="exportCsv" :disabled="!filtered.length">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 1v9"/>
            <polyline points="4 6 8 10 12 6"/>
            <path d="M2 13h12v2H2z" fill="currentColor" stroke="none"/>
          </svg>
          Export CSV
        </button>
      </div>
    </header>

    <nav class="tabs">
      <button
        v-for="t in tabs"
        :key="t"
        class="tab"
        :class="{ active: activeTab === t }"
        @click="activeTab = t"
      >
        {{ t }}
        <span class="tab-count">{{ tabCounts[t] ?? 0 }}</span>
      </button>
    </nav>

    <div v-if="store.loading" class="status-bar">Loading…</div>
    <div v-else-if="store.error" class="status-bar is-error">Error: {{ store.error }}</div>

    <div v-else class="table-card">
      <table class="job-table tabular-nums">
        <thead>
          <tr>
            <th>ID</th>
            <th>Title</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Due</th>
            <th>Resource Group</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="j in filtered" :key="j.id">
            <td class="mono">{{ j.id }}</td>
            <td>{{ j.title }}</td>
            <td>
              <span class="status-pill" :class="statusClass(j.status)">{{ j.status }}</span>
            </td>
            <td>{{ j.assignee }}</td>
            <td>{{ j.dueDate }}</td>
            <td>{{ j.resourceGroup }}</td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="6" class="empty">No jobs in this tab.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.jobs { display: flex; flex-direction: column; gap: 1rem; }

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  flex-wrap: wrap;
}
.title-block h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--bridge-text);
  letter-spacing: -0.01em;
}
.subtitle {
  font-size: 0.8125rem;
  color: var(--bridge-text-muted);
  margin-top: 2px;
}
.actions { display: flex; gap: 8px; }

.tabs {
  display: flex;
  gap: 0;
  border-bottom: 1px solid var(--bridge-border);
}
.tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  background: transparent;
  color: var(--bridge-text-muted);
  font-family: var(--bridge-font);
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.tab:hover { color: var(--bridge-text); }
.tab.active {
  color: var(--bridge-primary);
  border-bottom-color: var(--bridge-primary);
}
.tab-count {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bridge-surface-subtle);
  color: var(--bridge-text-muted);
  border: 1px solid var(--bridge-border);
}
.tab.active .tab-count {
  background: var(--bridge-primary);
  color: #fff;
  border-color: var(--bridge-primary);
}

.status-bar {
  padding: 12px 16px;
  border-radius: var(--bridge-radius-md);
  background: var(--bridge-surface-subtle);
  font-size: 0.875rem;
  color: var(--bridge-text-muted);
  &.is-error { background: #fdecef; color: var(--bridge-error); }
}

.table-card {
  background: #fff;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-md);
  overflow: hidden;
  box-shadow: var(--bridge-elev-1);
}
.job-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}
.job-table thead th {
  text-align: left;
  padding: 10px 14px;
  font-weight: 600;
  color: var(--bridge-text-muted);
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: var(--bridge-surface-subtle);
  border-bottom: 1px solid var(--bridge-border);
}
.job-table tbody td {
  padding: 10px 14px;
  border-bottom: 1px solid var(--bridge-border);
  color: var(--bridge-text);
  vertical-align: middle;
}
.job-table tbody tr:last-child td { border-bottom: none; }
.job-table tbody tr:hover { background: var(--bridge-surface-subtle); }

.mono { font-family: var(--bridge-font-mono); font-size: 0.8125rem; color: var(--bridge-text-muted); }
.empty {
  text-align: center;
  padding: 40px 20px;
  color: var(--bridge-text-muted);
  font-style: italic;
}

.status-pill {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  background: var(--bridge-slate);
  color: var(--bridge-charcoal);
}
.status-pill.is-done { background: #dcfce7; color: #166534; }
.status-pill.is-running { background: #e0ecff; color: #133164; }
.status-pill.is-error { background: #fee2e2; color: #991b1b; }
.status-pill.is-pending { background: #fef3c7; color: #92400e; }
</style>
