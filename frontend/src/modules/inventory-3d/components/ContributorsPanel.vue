<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Selection, ContributorRow } from '../store.js'

const props = defineProps<{
  selection: Selection
  contributors: ContributorRow[]
  loading: boolean
}>()
const emit = defineEmits<{ close: [] }>()

const tabs = ['Contributors', 'Trend', 'Policy'] as const
type Tab = typeof tabs[number]
const activeTab = ref<Tab>('Contributors')

const inflows = computed(() => props.contributors.filter((c) => c.qty > 0))
const outflows = computed(() => props.contributors.filter((c) => c.qty < 0))

function fmt(n: number): string { return n.toLocaleString() }
function fmtSigned(n: number): string { return (n >= 0 ? '+' : '') + n.toLocaleString() }

const sparklinePath = computed(() => {
  const series = props.selection.projection.series
  if (!series.length) return ''
  const w = 600
  const h = 60
  const xs = series.length
  const min = Math.min(...series.map((s) => s.runningBalance), 0)
  const max = Math.max(...series.map((s) => s.runningBalance), 1)
  const range = max - min || 1
  return series.map((s, i) => {
    const x = (i / (xs - 1)) * w
    const y = h - ((s.runningBalance - min) / range) * h
    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
})

const todayIndex = computed(() => {
  const series = props.selection.projection.series
  return series.findIndex((s) => s.date === props.selection.date)
})
</script>

<template>
  <div class="panel">
    <header class="panel-header">
      <div class="panel-title">
        <strong>{{ selection.partNum }}</strong>
        <span class="panel-meta">{{ selection.date }} · balance {{ fmt(selection.point.runningBalance) }} {{ selection.projection.uom }}</span>
      </div>
      <div class="panel-deltas">
        <span class="delta inflow" v-if="selection.point.inflow > 0">+{{ fmt(selection.point.inflow) }} in</span>
        <span class="delta outflow" v-if="selection.point.outflow > 0">-{{ fmt(selection.point.outflow) }} out</span>
        <span class="delta flat" v-if="!selection.point.inflow && !selection.point.outflow">no movement</span>
      </div>
      <button class="btn btn-icon close" @click="emit('close')" title="Close">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M11.7 4.3a1 1 0 0 0-1.4 0L8 6.6 5.7 4.3a1 1 0 1 0-1.4 1.4L6.6 8l-2.3 2.3a1 1 0 1 0 1.4 1.4L8 9.4l2.3 2.3a1 1 0 0 0 1.4-1.4L9.4 8l2.3-2.3a1 1 0 0 0 0-1.4Z"/>
        </svg>
      </button>
    </header>

    <nav class="tabs">
      <button v-for="t in tabs" :key="t" class="tab" :class="{ active: activeTab === t }" @click="activeTab = t">{{ t }}</button>
    </nav>

    <section class="tab-content">
      <div v-if="activeTab === 'Contributors'" class="contributors">
        <div v-if="loading" class="empty">Loading contributors…</div>
        <div v-else-if="!contributors.length" class="empty">No movements scheduled for this part on {{ selection.date }}.</div>
        <template v-else>
          <div v-if="inflows.length" class="group">
            <h4 class="group-title">Inflow <span class="group-count">{{ inflows.length }}</span></h4>
            <table class="contrib-table tabular-nums">
              <thead><tr><th>Source</th><th>ID</th><th>Status</th><th class="right">Qty</th></tr></thead>
              <tbody>
                <tr v-for="c in inflows" :key="c.source + c.sourceFile">
                  <td><span class="source-pill" :class="`src-${c.source.toLowerCase()}`">{{ c.source }}</span></td>
                  <td class="mono">{{ c.sourceFile }}</td>
                  <td>
                    <span v-if="c.firm" class="status-pill is-firm">firm</span>
                    <span v-if="c.released" class="status-pill is-released">released</span>
                    <span v-if="!c.firm && !c.released" class="status-pill is-planned">planned</span>
                  </td>
                  <td class="right qty inflow">{{ fmtSigned(c.qty) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div v-if="outflows.length" class="group">
            <h4 class="group-title">Outflow <span class="group-count">{{ outflows.length }}</span></h4>
            <table class="contrib-table tabular-nums">
              <thead><tr><th>Source</th><th>ID</th><th>Status</th><th class="right">Qty</th></tr></thead>
              <tbody>
                <tr v-for="c in outflows" :key="c.source + c.sourceFile">
                  <td><span class="source-pill" :class="`src-${c.source.toLowerCase()}`">{{ c.source }}</span></td>
                  <td class="mono">{{ c.sourceFile }}</td>
                  <td>
                    <span v-if="c.firm" class="status-pill is-firm">firm</span>
                    <span v-if="c.released" class="status-pill is-released">released</span>
                    <span v-if="!c.firm && !c.released" class="status-pill is-planned">planned</span>
                  </td>
                  <td class="right qty outflow">{{ fmtSigned(c.qty) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>

      <div v-else-if="activeTab === 'Trend'" class="trend">
        <svg viewBox="0 0 600 60" preserveAspectRatio="none" class="spark">
          <path :d="sparklinePath" fill="none" stroke="var(--bridge-primary)" stroke-width="2" />
          <line v-if="todayIndex >= 0"
            :x1="(todayIndex / Math.max(1, selection.projection.series.length - 1)) * 600"
            :x2="(todayIndex / Math.max(1, selection.projection.series.length - 1)) * 600"
            y1="0" y2="60" stroke="var(--bridge-warning)" stroke-width="1" stroke-dasharray="3,3" />
        </svg>
        <div class="trend-meta">
          <span>Opening QOH <strong>{{ fmt(selection.projection.qoh) }}</strong></span>
          <span>Expected min <strong>{{ fmt(selection.projection.expectedMin) }}</strong></span>
          <span>Expected max <strong>{{ fmt(selection.projection.expectedMax) }}</strong></span>
        </div>
      </div>

      <div v-else-if="activeTab === 'Policy'" class="policy">
        <div class="policy-grid">
          <div class="policy-row red">
            <span class="dot"></span>
            <span class="label">Target Min (policy floor)</span>
            <strong>{{ fmt(selection.projection.targetMin) }} {{ selection.projection.uom }}</strong>
          </div>
          <div class="policy-row red">
            <span class="dot"></span>
            <span class="label">Target Max (policy cap)</span>
            <strong>{{ fmt(selection.projection.targetMax) }} {{ selection.projection.uom }}</strong>
          </div>
          <div class="policy-row blue">
            <span class="dot"></span>
            <span class="label">Expected Min (projected)</span>
            <strong>{{ fmt(selection.projection.expectedMin) }} {{ selection.projection.uom }}</strong>
          </div>
          <div class="policy-row blue">
            <span class="dot"></span>
            <span class="label">Expected Max (projected)</span>
            <strong>{{ fmt(selection.projection.expectedMax) }} {{ selection.projection.uom }}</strong>
          </div>
          <div class="policy-row neutral">
            <span class="dot dot-neutral"></span>
            <span class="label">Unit price</span>
            <strong>${{ selection.projection.unitPrice.toFixed(2) }}</strong>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.panel {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  background: #fff;
  border-top: 1px solid var(--bridge-border);
  max-height: 48%;
  overflow: auto;
  box-shadow: 0 -8px 24px rgba(16, 24, 40, 0.08);
  z-index: 10;
}
.panel-header {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 16px;
  padding: 12px 20px;
  border-bottom: 1px solid var(--bridge-border);
}
.panel-title {
  display: flex;
  flex-direction: column;
  gap: 2px;
  strong { font-size: 1rem; font-weight: 700; color: var(--bridge-text); }
}
.panel-meta {
  font-size: 0.75rem;
  color: var(--bridge-text-muted);
  font-weight: 500;
  letter-spacing: 0.01em;
  text-transform: uppercase;
}
.panel-deltas { display: flex; gap: 8px; }
.delta {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 999px;
  letter-spacing: 0.02em;
  &.inflow { background: #dcfce7; color: #166534; }
  &.outflow { background: #fee2e2; color: #991b1b; }
  &.flat { background: var(--bridge-surface-subtle); color: var(--bridge-text-muted); }
}
.close { width: 28px; height: 28px; }

.tabs { display: flex; padding: 0 20px; border-bottom: 1px solid var(--bridge-border); }
.tab {
  padding: 10px 14px;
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
.tab.active { color: var(--bridge-primary); border-bottom-color: var(--bridge-primary); }

.tab-content { padding: 16px 20px 20px; }

.contributors { display: grid; gap: 18px; grid-template-columns: 1fr 1fr; }
.group-title {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--bridge-text-muted);
  margin-bottom: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.group-count {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--bridge-surface-subtle);
  border: 1px solid var(--bridge-border);
  color: var(--bridge-text);
}
.contrib-table { width: 100%; border-collapse: collapse; font-size: 0.8125rem; }
.contrib-table thead th {
  text-align: left;
  padding: 6px 10px;
  font-weight: 600;
  color: var(--bridge-text-muted);
  font-size: 0.6875rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  background: var(--bridge-surface-subtle);
}
.contrib-table tbody td { padding: 6px 10px; border-bottom: 1px solid var(--bridge-border); }
.contrib-table tbody tr:last-child td { border-bottom: none; }
.right { text-align: right; }
.qty { font-weight: 700; }
.qty.inflow { color: #166534; }
.qty.outflow { color: #991b1b; }
.mono { font-family: var(--bridge-font-mono); font-size: 0.75rem; color: var(--bridge-text); }

.source-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 4px;
  letter-spacing: 0.06em;
  &.src-jb { background: #e0ecff; color: var(--bridge-primary); }
  &.src-po { background: #dcfce7; color: #166534; }
  &.src-so { background: #fee2e2; color: #991b1b; }
}
.status-pill {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  margin-right: 4px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  &.is-firm { background: var(--bridge-slate); color: var(--bridge-charcoal); }
  &.is-released { background: #e0ecff; color: var(--bridge-primary); }
  &.is-planned { background: #fef3c7; color: #92400e; }
}

.empty {
  text-align: center;
  padding: 24px;
  color: var(--bridge-text-muted);
  font-style: italic;
}

.trend { display: flex; flex-direction: column; gap: 12px; }
.spark {
  width: 100%;
  height: 60px;
  background: var(--bridge-surface-subtle);
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-sm);
}
.trend-meta {
  display: flex;
  justify-content: space-around;
  font-size: 0.8125rem;
  color: var(--bridge-text-muted);
  strong { color: var(--bridge-text); margin-left: 6px; }
}

.policy-grid { display: grid; gap: 8px; }
.policy-row {
  display: grid;
  grid-template-columns: 12px 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-sm);
  font-size: 0.875rem;
  .dot { width: 10px; height: 10px; border-radius: 50%; }
  .label { color: var(--bridge-text-muted); }
  strong { color: var(--bridge-text); font-weight: 700; }
  &.red .dot { background: var(--bridge-error); }
  &.blue .dot { background: var(--bridge-primary); }
  .dot-neutral { background: var(--bridge-text-muted); }
}
</style>
