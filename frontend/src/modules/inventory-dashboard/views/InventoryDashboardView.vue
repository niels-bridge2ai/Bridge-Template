<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Bar, Line } from 'vue-chartjs'
import {
  Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale,
  LinearScale, LineElement, PointElement, Filler
} from 'chart.js'
import { useInventoryDashboardStore } from '../store.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement, Filler)

const store = useInventoryDashboardStore()

const PRIMARY = '#133164'
const STEEL = '#5e6977'

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: '#0f1c33', padding: 10, cornerRadius: 6 }
  },
  scales: {
    x: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 } },
    y: { grid: { color: 'rgba(15,28,51,0.05)' }, ticks: { color: STEEL, font: { family: 'Inter', size: 11 } }, beginAtZero: true }
  }
}

function fmtShortDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
function fmtUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`
  return `$${n.toFixed(0)}`
}
function fmtPct(n: number): string { return `${(n * 100).toFixed(1)}%` }
function fmtNum(n: number, digits = 1): string { return n.toLocaleString(undefined, { maximumFractionDigits: digits }) }

const stockoutData = computed(() => {
  if (!store.kpis) return { labels: [], datasets: [] }
  return {
    labels: store.kpis.stockoutTimeline.map((p) => fmtShortDate(p.date)),
    datasets: [{
      label: 'Parts in stockout',
      data: store.kpis.stockoutTimeline.map((p) => p.partsNegative),
      backgroundColor: '#d7263d',
      hoverBackgroundColor: '#a31b2e',
      borderRadius: 3,
      maxBarThickness: 14
    }]
  }
})

const valueData = computed(() => {
  if (!store.kpis) return { labels: [], datasets: [] }
  return {
    labels: store.kpis.inventoryValueOverTime.map((p) => fmtShortDate(p.date)),
    datasets: [{
      label: 'Inventory value (USD)',
      data: store.kpis.inventoryValueOverTime.map((p) => Math.round(p.valueUsd)),
      borderColor: PRIMARY,
      backgroundColor: 'rgba(19,49,100,0.12)',
      fill: true,
      tension: 0.35,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4
    }]
  }
})

onMounted(() => store.fetchKpis())
</script>

<template>
  <div class="dashboard">
    <header class="topbar">
      <div class="title-block">
        <h2>Inventory Cockpit</h2>
        <p v-if="store.kpis" class="subtitle">As of {{ store.kpis.asOf }} · {{ store.kpis.horizonDays }}-day horizon · 25 parts</p>
      </div>
      <div class="actions">
        <button class="btn btn-outline" @click="store.fetchKpis" :disabled="store.loading">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 8a6 6 0 1 1-1.76-4.24"/><polyline points="14 2 14 6 10 6"/>
          </svg>
          Refresh
        </button>
      </div>
    </header>

    <div v-if="store.loading" class="status-bar">Loading KPIs…</div>
    <div v-else-if="store.error" class="status-bar is-error">Error: {{ store.error }}</div>

    <template v-else-if="store.kpis">
      <section class="kpis">
        <div class="kpi">
          <div class="kpi-label">Days of Supply</div>
          <div class="kpi-value tabular-nums">{{ fmtNum(store.kpis.daysOfSupply) }}</div>
          <div class="kpi-sub">median across parts</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Inventory Turnover</div>
          <div class="kpi-value tabular-nums">{{ fmtNum(store.kpis.inventoryTurnover, 2) }}×</div>
          <div class="kpi-sub">demand ÷ avg inventory</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Avg Days to Sell</div>
          <div class="kpi-value tabular-nums">{{ fmtNum(store.kpis.avgDaysToSell) }}</div>
          <div class="kpi-sub">horizon ÷ turnover</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Stock-Outs</div>
          <div class="kpi-value tabular-nums" :class="{ alert: store.kpis.stockOuts > 0 }">{{ store.kpis.stockOuts }}</div>
          <div class="kpi-sub">parts negative anywhere in horizon</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Service Level</div>
          <div class="kpi-value tabular-nums" :class="serviceTone(store.kpis.serviceLevel)">{{ fmtPct(store.kpis.serviceLevel) }}</div>
          <div class="kpi-sub">demand units covered before stockout</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Average Inventory</div>
          <div class="kpi-value tabular-nums">{{ fmtUsd(store.kpis.averageInventoryUsd) }}</div>
          <div class="kpi-sub">avg balance × unit price</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Holding Cost</div>
          <div class="kpi-value tabular-nums">{{ fmtUsd(store.kpis.holdingCostUsd) }}</div>
          <div class="kpi-sub">25%/yr × horizon, on avg inventory</div>
        </div>
      </section>

      <section class="charts">
        <div class="chart-card">
          <header><h3>Stockout timeline</h3><span class="chart-meta">parts negative per day</span></header>
          <div class="chart-body"><Bar :data="stockoutData" :options="baseOptions" /></div>
        </div>
        <div class="chart-card">
          <header><h3>Inventory value over time</h3><span class="chart-meta">total USD across 25 parts</span></header>
          <div class="chart-body"><Line :data="valueData" :options="baseOptions" /></div>
        </div>
      </section>
    </template>
  </div>
</template>

<script lang="ts">
function serviceTone(level: number) {
  if (level >= 0.95) return 'tone-good'
  if (level >= 0.8) return 'tone-warn'
  return 'tone-bad'
}
export default { methods: { serviceTone } }
</script>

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
  padding: 14px 18px;
  border-radius: var(--bridge-radius-md);
  border: 1px solid var(--bridge-border);
  box-shadow: var(--bridge-elev-1);
}
.kpi-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bridge-text-muted);
}
.kpi-value {
  font-size: 1.625rem;
  font-weight: 700;
  color: var(--bridge-text);
  letter-spacing: -0.01em;
  line-height: 1.1;
  margin: 4px 0 2px;
  &.alert, &.tone-bad { color: var(--bridge-error); }
  &.tone-warn { color: var(--bridge-warning); }
  &.tone-good { color: #15803d; }
}
.kpi-sub { font-size: 0.75rem; color: var(--bridge-text-muted); }

.charts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
  gap: 12px;
}
.chart-card {
  background: #fff;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-md);
  box-shadow: var(--bridge-elev-1);
  overflow: hidden;
}
.chart-card header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--bridge-border);
  h3 { font-size: 0.875rem; font-weight: 600; color: var(--bridge-text); }
}
.chart-meta { font-size: 0.75rem; color: var(--bridge-text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
.chart-body { padding: 12px 16px 16px; height: 260px; }
</style>
