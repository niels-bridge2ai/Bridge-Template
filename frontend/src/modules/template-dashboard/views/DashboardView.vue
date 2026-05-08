<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Line, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale,
  LinearScale, LineElement, PointElement, Filler
} from 'chart.js'
import { useDashboardStore } from '../store.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement, Filler)

const store = useDashboardStore()

const PRIMARY = '#133164'
const ACCENT = '#54c6a2'
const STEEL = '#5e6977'

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: true,
      position: 'bottom' as const,
      labels: { color: STEEL, font: { family: 'Inter', size: 12, weight: 500 }, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'circle' }
    },
    tooltip: { backgroundColor: '#0f1c33', padding: 10, cornerRadius: 6 }
  },
  scales: {
    x: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 11 } } },
    y: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 11 } }, beginAtZero: true }
  }
}

const throughputData = computed(() => {
  if (!store.snapshot) return { labels: [], datasets: [] }
  const palette = [
    { border: PRIMARY, fill: 'rgba(19,49,100,0.12)' },
    { border: ACCENT, fill: 'rgba(84,198,162,0.18)' }
  ]
  return {
    labels: store.snapshot.throughput.labels,
    datasets: store.snapshot.throughput.datasets.map((d, i) => ({
      ...d,
      borderColor: palette[i % palette.length].border,
      backgroundColor: palette[i % palette.length].fill,
      fill: true,
      borderWidth: 2,
      tension: 0.35,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointBackgroundColor: palette[i % palette.length].border
    }))
  }
})

const byGroupData = computed(() => {
  if (!store.snapshot) return { labels: [], datasets: [] }
  return {
    labels: store.snapshot.byResourceGroup.labels,
    datasets: store.snapshot.byResourceGroup.datasets.map((d) => ({
      ...d,
      backgroundColor: PRIMARY,
      hoverBackgroundColor: '#0f254e',
      borderRadius: 4,
      maxBarThickness: 36
    }))
  }
})

function deltaTone(delta: string): 'up' | 'down' | 'flat' {
  const trimmed = delta.trim()
  if (!trimmed || trimmed === '0' || trimmed === '0%') return 'flat'
  if (trimmed.startsWith('+')) return 'up'
  if (trimmed.startsWith('-')) return 'down'
  return 'flat'
}

onMounted(() => store.fetchSnapshot())
</script>

<template>
  <div class="dashboard">
    <header class="topbar">
      <div class="title-block">
        <h2>Production Status</h2>
        <p class="subtitle">Live operational snapshot</p>
      </div>
      <div class="actions">
        <button class="btn btn-outline" @click="store.fetchSnapshot" :disabled="store.loading">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8a6 6 0 1 1-1.76-4.24"/>
            <polyline points="14 2 14 6 10 6"/>
          </svg>
          Refresh
        </button>
      </div>
    </header>

    <div v-if="store.loading" class="status-bar">Loading…</div>
    <div v-else-if="store.error" class="status-bar is-error">Error: {{ store.error }}</div>

    <template v-else-if="store.snapshot">
      <section class="kpis">
        <div v-for="k in store.snapshot.kpis" :key="k.label" class="kpi">
          <div class="kpi-label">{{ k.label }}</div>
          <div class="kpi-value tabular-nums">{{ k.value }}</div>
          <div class="kpi-delta" :class="`tone-${deltaTone(k.delta)}`">
            <span class="delta-arrow" v-if="deltaTone(k.delta) === 'up'">▲</span>
            <span class="delta-arrow" v-else-if="deltaTone(k.delta) === 'down'">▼</span>
            <span class="delta-arrow" v-else>·</span>
            {{ k.delta || '0' }}
          </div>
        </div>
      </section>

      <section class="charts">
        <div class="chart-card">
          <header><h3>Throughput</h3><span class="chart-meta">past week</span></header>
          <div class="chart-body"><Line :data="throughputData" :options="chartOptions" /></div>
        </div>
        <div class="chart-card">
          <header><h3>Queue by Resource Group</h3><span class="chart-meta">current</span></header>
          <div class="chart-body"><Bar :data="byGroupData" :options="chartOptions" /></div>
        </div>
      </section>

      <section class="events">
        <header><h3>Recent Events</h3><span class="chart-meta">{{ store.snapshot.recentEvents.length }} entries</span></header>
        <ul>
          <li v-for="(e, i) in store.snapshot.recentEvents" :key="i">
            <span class="event-dot" :class="`level-${e.level}`"></span>
            <time class="ts tabular-nums">{{ e.ts }}</time>
            <span class="msg">{{ e.message }}</span>
            <span class="level-tag" :class="`level-${e.level}`">{{ e.level }}</span>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>

<style lang="scss" scoped>
.dashboard { display: flex; flex-direction: column; gap: 1.25rem; }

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
.subtitle { font-size: 0.8125rem; color: var(--bridge-text-muted); margin-top: 2px; }
.actions { display: flex; gap: 8px; }

.status-bar {
  padding: 12px 16px;
  border-radius: var(--bridge-radius-md);
  background: var(--bridge-surface-subtle);
  font-size: 0.875rem;
  color: var(--bridge-text-muted);
  &.is-error { background: #fdecef; color: var(--bridge-error); }
}

.kpis {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
}
.kpi {
  background: #fff;
  padding: 16px 18px;
  border-radius: var(--bridge-radius-md);
  border: 1px solid var(--bridge-border);
  box-shadow: var(--bridge-elev-1);
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bridge-text-muted);
}
.kpi-value {
  font-size: 1.75rem;
  font-weight: 700;
  color: var(--bridge-text);
  letter-spacing: -0.01em;
  line-height: 1.1;
}
.kpi-delta {
  font-size: 0.8125rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  &.tone-up { color: #15803d; }
  &.tone-down { color: var(--bridge-error); }
  &.tone-flat { color: var(--bridge-text-muted); }
}
.delta-arrow { font-size: 0.7rem; }

.charts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 12px;
}
.chart-card,
.events {
  background: #fff;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-md);
  box-shadow: var(--bridge-elev-1);
  overflow: hidden;
}
.chart-card header,
.events header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--bridge-border);
}
.chart-card h3,
.events h3 {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--bridge-text);
}
.chart-meta {
  font-size: 0.75rem;
  color: var(--bridge-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.chart-body {
  padding: 12px 16px 16px;
  height: 240px;
}

.events ul { list-style: none; }
.events li {
  display: grid;
  grid-template-columns: 14px 80px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--bridge-border);
  font-size: 0.875rem;
}
.events li:last-child { border-bottom: none; }
.event-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--bridge-text-muted);
  &.level-info { background: var(--bridge-primary); }
  &.level-warn { background: var(--bridge-warning); }
  &.level-error { background: var(--bridge-error); }
}
.ts { font-size: 0.8125rem; color: var(--bridge-text-muted); }
.msg { color: var(--bridge-text); }
.level-tag {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  background: var(--bridge-slate);
  color: var(--bridge-charcoal);
  &.level-info { background: #e0ecff; color: var(--bridge-primary); }
  &.level-warn { background: #fef3c7; color: #92400e; }
  &.level-error { background: #fee2e2; color: #991b1b; }
}
</style>
