<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Line, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement
} from 'chart.js'
import { useDashboardStore } from '../store.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement)

const store = useDashboardStore()

const throughputData = computed(() => store.snapshot ? {
  labels: store.snapshot.throughput.labels,
  datasets: store.snapshot.throughput.datasets.map((d) => ({ ...d, borderColor: '#4f46e5', backgroundColor: 'rgba(79,70,229,.2)' }))
} : { labels: [], datasets: [] })

const byGroupData = computed(() => store.snapshot ? {
  labels: store.snapshot.byResourceGroup.labels,
  datasets: store.snapshot.byResourceGroup.datasets.map((d) => ({ ...d, backgroundColor: '#10b981' }))
} : { labels: [], datasets: [] })

onMounted(() => store.fetchSnapshot())
</script>

<template>
  <div class="dashboard">
    <div class="topbar">
      <h2>Production Status</h2>
      <button @click="store.fetchSnapshot">Refresh</button>
    </div>
    <div v-if="store.loading">Loading…</div>
    <div v-else-if="store.error" class="error">Error: {{ store.error }}</div>
    <template v-else-if="store.snapshot">
      <div class="kpis">
        <div v-for="k in store.snapshot.kpis" :key="k.label" class="kpi">
          <div class="kpi-label">{{ k.label }}</div>
          <div class="kpi-value">{{ k.value }}</div>
          <div class="kpi-delta">{{ k.delta }}</div>
        </div>
      </div>
      <div class="charts">
        <div class="chart"><h3>Throughput (week)</h3><Line :data="throughputData" /></div>
        <div class="chart"><h3>Queue by Resource Group</h3><Bar :data="byGroupData" /></div>
      </div>
      <div class="events">
        <h3>Recent Events</h3>
        <ul>
          <li v-for="(e, i) in store.snapshot.recentEvents" :key="i" :class="`level-${e.level}`">
            <span class="ts">{{ e.ts }}</span> — {{ e.message }}
          </li>
        </ul>
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem; }
.kpi { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.kpi-label { font-size: 12px; text-transform: uppercase; color: #64748b; }
.kpi-value { font-size: 28px; font-weight: 600; margin: .25rem 0; }
.kpi-delta { font-size: 13px; color: #10b981; }
.charts { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.5rem; }
.chart { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.events { background: #fff; padding: 1rem; border-radius: 6px; border: 1px solid #e2e8f0; }
.events ul { list-style: none; padding: 0; margin: 0; }
.events li { padding: .25rem 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
.level-warn { color: #b45309; }
.level-error { color: #dc2626; }
.ts { color: #64748b; font-size: 12px; }
.error { color: #dc2626; }
</style>
