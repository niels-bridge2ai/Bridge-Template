<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { useInventoryStore } from '../store.js'
import type { PartProjection } from '../store.js'
import ContributorsPanel from '../components/ContributorsPanel.vue'

const store = useInventoryStore()
const canvasContainer = ref<HTMLDivElement>()
const isFullscreen = ref(false)
const currentView = ref<'3d' | 'top'>('3d')

let renderer: THREE.WebGLRenderer | undefined
let labelRenderer: CSS2DRenderer | undefined
let scene: THREE.Scene | undefined
let perspectiveCamera: THREE.PerspectiveCamera | undefined
let orthoCamera: THREE.OrthographicCamera | undefined
let camera: THREE.Camera | undefined
let controls: OrbitControls | undefined
let raf = 0
let resizeObserver: ResizeObserver | undefined

const meshIndex = new Map<THREE.Mesh, { partNum: string; date: string }>()
const sceneObjects: THREE.Object3D[] = []
const actualSliceGroup = new THREE.Group()
const expectedSliceGroup = new THREE.Group()

const SPACING = 8
const BOX_SIZE = 3
const MAX_HEIGHT = 30

function partScale(p: PartProjection): number {
  const top = Math.max(p.targetMax * 1.3, p.expectedMax * 1.1, p.qoh, 1)
  return MAX_HEIGHT / top
}

function balanceColor(balance: number, p: PartProjection): number {
  if (balance <= 0) return 0xd7263d           // red — stockout
  if (balance < p.targetMin) return 0xe79a17  // amber — below floor
  if (balance > p.targetMax) return 0x2563eb  // blue — over cap
  return 0x23d160                              // green — healthy band
}

function makeLabel(text: string, kind: 'value' | 'title' | 'plaque'): CSS2DObject {
  const div = document.createElement('div')
  div.className = `scene-label ${kind}`
  div.textContent = text
  return new CSS2DObject(div)
}

function formatDateShort(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function initThree() {
  const container = canvasContainer.value
  if (!container) return
  const w = container.clientWidth
  const h = container.clientHeight
  const aspect = w / h

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xffffff)

  perspectiveCamera = new THREE.PerspectiveCamera(45, aspect, 0.1, 2000)
  orthoCamera = new THREE.OrthographicCamera(-50 * aspect, 50 * aspect, 50, -50, 1, 2000)
  camera = perspectiveCamera

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(w, h)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  ;(renderer as any).outputColorSpace = THREE.SRGBColorSpace
  ;(renderer as any).toneMapping = THREE.ACESFilmicToneMapping
  ;(renderer as any).toneMappingExposure = 0.85
  container.appendChild(renderer.domElement)

  labelRenderer = new CSS2DRenderer()
  labelRenderer.setSize(w, h)
  labelRenderer.domElement.style.position = 'absolute'
  labelRenderer.domElement.style.top = '0'
  labelRenderer.domElement.style.left = '0'
  labelRenderer.domElement.style.pointerEvents = 'none'
  container.appendChild(labelRenderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.06

  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const dir = new THREE.DirectionalLight(0xffffff, 0.5)
  dir.position.set(60, 160, 80)
  dir.castShadow = true
  dir.shadow.mapSize.set(1024, 1024)
  dir.shadow.camera.near = 10
  dir.shadow.camera.far = 600
  dir.shadow.camera.left = -200
  dir.shadow.camera.right = 200
  dir.shadow.camera.top = 200
  dir.shadow.camera.bottom = -200
  scene.add(dir)
  scene.add(dir.target)
  const fill = new THREE.DirectionalLight(0xffffff, 0.25)
  fill.position.set(-50, 80, -50)
  scene.add(fill)

  // Ground (shadow-only)
  const groundGeo = new THREE.PlaneGeometry(800, 800)
  const groundMat = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.12 })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(400, 0, 400)
  ground.receiveShadow = true
  scene.add(ground)

  // Subtle grid
  const gridSize = 600
  const divisions = Math.floor(gridSize / SPACING)
  const grid = new THREE.GridHelper(gridSize, divisions, 0x999999, 0x999999)
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.22
  grid.position.set(gridSize / 2, 0, gridSize / 2)
  scene.add(grid)

  scene.add(actualSliceGroup)
  scene.add(expectedSliceGroup)

  renderer.domElement.addEventListener('click', onClick)

  positionCameraInitial()
  animate()
}

function positionCameraInitial() {
  const parts = store.projections.length
  const dates = store.dates.length
  if (!parts || !dates) return
  const cx = ((parts + 1) * SPACING) / 2
  const cz = ((dates + 1) * SPACING) / 2
  if (perspectiveCamera) {
    const dist = Math.max(parts, dates) * SPACING * 0.8 + 30
    perspectiveCamera.position.set(cx + dist * 0.55, dist * 0.65, cz + dist * 0.95)
    perspectiveCamera.lookAt(cx, 0, cz)
  }
  if (controls) {
    controls.target.set(cx, 0, cz)
    controls.update()
  }
}

function clearSceneObjects() {
  if (!scene) return
  for (const o of sceneObjects) {
    scene.remove(o)
    o.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        const m = c as THREE.Mesh
        m.geometry?.dispose()
        const mat = m.material
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose())
        else mat?.dispose?.()
      }
    })
  }
  sceneObjects.length = 0
  meshIndex.clear()

  for (const g of [actualSliceGroup, expectedSliceGroup]) {
    while (g.children.length) {
      const c = g.children[0]
      g.remove(c)
      if ((c as THREE.Mesh).isMesh) {
        const m = c as THREE.Mesh
        m.geometry?.dispose()
        const mat = m.material
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose())
        else mat?.dispose?.()
      }
    }
  }
}

function buildScene() {
  if (!scene) return
  clearSceneObjects()
  const projections = store.projections
  const dates = store.dates
  if (!projections.length || !dates.length) return

  const datesLen = dates.length

  for (let i = 0; i < projections.length; i++) {
    const p = projections[i]
    const x = (i + 1) * SPACING
    const scale = partScale(p)

    // Bars
    for (let j = 0; j < p.series.length; j++) {
      const pt = p.series[j]
      const z = (j + 1) * SPACING
      const visible = Math.max(0, pt.runningBalance)
      if (visible <= 0 && pt.runningBalance >= 0) continue
      const height = Math.max(0.4, visible * scale)
      const geo = new THREE.BoxGeometry(BOX_SIZE, height, BOX_SIZE)
      const mat = new THREE.MeshStandardMaterial({
        color: balanceColor(pt.runningBalance, p),
        roughness: 0.55,
        metalness: 0.05,
        transparent: true,
        opacity: pt.runningBalance < 0 ? 0.7 : 0.95
      })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.set(x, height / 2, z)
      mesh.castShadow = true
      mesh.receiveShadow = true
      scene.add(mesh)
      sceneObjects.push(mesh)
      meshIndex.set(mesh, { partNum: p.partNum, date: pt.date })
    }

    // Slice planes — span this part's column over the entire date range
    const sliceWidth = BOX_SIZE * 1.4
    const sliceDepth = (datesLen + 1) * SPACING
    const sliceCenterZ = ((datesLen + 1) * SPACING) / 2

    const addSlice = (yValue: number, color: number, group: THREE.Group, opacity = 0.22) => {
      const planeGeo = new THREE.PlaneGeometry(sliceWidth, sliceDepth)
      const planeMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false
      })
      const plane = new THREE.Mesh(planeGeo, planeMat)
      plane.rotation.x = -Math.PI / 2
      plane.position.set(x, Math.max(0, yValue), sliceCenterZ)
      group.add(plane)

      // Edge lines (front + back) for visibility
      const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 })
      for (const edgeZ of [SPACING / 2, sliceDepth - SPACING / 2]) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x - sliceWidth / 2, Math.max(0, yValue), edgeZ),
          new THREE.Vector3(x + sliceWidth / 2, Math.max(0, yValue), edgeZ)
        ])
        const line = new THREE.Line(lineGeo, edgeMat)
        group.add(line)
      }
    }

    addSlice(p.targetMin * scale, 0xd7263d, actualSliceGroup, 0.20)
    addSlice(p.targetMax * scale, 0xd7263d, actualSliceGroup, 0.20)
    addSlice(Math.max(0, p.expectedMin * scale), 0x1d4ed8, expectedSliceGroup, 0.18)
    addSlice(p.expectedMax * scale, 0x1d4ed8, expectedSliceGroup, 0.18)

    // Part label (X axis, front edge)
    const partLabel = document.createElement('div')
    partLabel.className = 'scene-label plaque'
    partLabel.textContent = p.partNum
    const partLabelObj = new CSS2DObject(partLabel)
    partLabelObj.position.set(x, 0, -SPACING * 0.7)
    scene.add(partLabelObj)
    sceneObjects.push(partLabelObj)
  }

  // Date labels (Z axis, left edge)
  for (let j = 0; j < dates.length; j++) {
    const z = (j + 1) * SPACING
    if (j % 3 !== 0 && j !== dates.length - 1) continue // every 3rd date for readability
    const lbl = makeLabel(formatDateShort(dates[j]), 'plaque')
    lbl.position.set(-SPACING * 0.7, 0, z)
    scene.add(lbl)
    sceneObjects.push(lbl)
  }

  // Axis titles
  const partsTitle = makeLabel('Parts →', 'title')
  partsTitle.position.set(((projections.length + 1) * SPACING) / 2, 0, -SPACING * 2.4)
  scene.add(partsTitle)
  sceneObjects.push(partsTitle)

  const datesTitle = makeLabel('Dates →', 'title')
  datesTitle.position.set(-SPACING * 2.4, 0, ((dates.length + 1) * SPACING) / 2)
  scene.add(datesTitle)
  sceneObjects.push(datesTitle)

  const yTitle = makeLabel('On-hand inventory ↑', 'title')
  yTitle.position.set(-SPACING * 2.4, MAX_HEIGHT, -SPACING * 2.4)
  scene.add(yTitle)
  sceneObjects.push(yTitle)

  applySliceVisibility()
}

function applySliceVisibility() {
  actualSliceGroup.visible = store.showActualSlice
  expectedSliceGroup.visible = store.showExpectedSlice
}

function animate() {
  raf = requestAnimationFrame(animate)
  if (controls) controls.update()
  if (renderer && scene && camera) renderer.render(scene, camera)
  if (labelRenderer && scene && camera) labelRenderer.render(scene, camera)
}

function onClick(ev: MouseEvent) {
  if (!renderer || !camera || !scene) return
  const rect = renderer.domElement.getBoundingClientRect()
  const ndc = new THREE.Vector2(
    ((ev.clientX - rect.left) / rect.width) * 2 - 1,
    -((ev.clientY - rect.top) / rect.height) * 2 + 1
  )
  const ray = new THREE.Raycaster()
  ray.setFromCamera(ndc, camera)
  const hits = ray.intersectObjects([...meshIndex.keys()])
  if (hits.length > 0) {
    const meta = meshIndex.get(hits[0].object as THREE.Mesh)!
    const projection = store.projections.find((p) => p.partNum === meta.partNum)!
    const point = projection.series.find((s) => s.date === meta.date)!
    store.select({ partNum: meta.partNum, date: meta.date, point, projection })
  } else {
    store.select(null)
  }
}

function updateRendererSize() {
  const container = canvasContainer.value
  if (!container || !renderer || !labelRenderer) return
  const w = container.clientWidth
  const h = container.clientHeight
  renderer.setSize(w, h)
  labelRenderer.setSize(w, h)
  const aspect = w / h
  if (perspectiveCamera) {
    perspectiveCamera.aspect = aspect
    perspectiveCamera.updateProjectionMatrix()
  }
  if (orthoCamera) {
    orthoCamera.left = -50 * aspect
    orthoCamera.right = 50 * aspect
    orthoCamera.updateProjectionMatrix()
  }
}

function switchView(target: '3d' | 'top') {
  if (!perspectiveCamera || !orthoCamera || !controls) return
  currentView.value = target
  const parts = store.projections.length
  const dates = store.dates.length
  const cx = ((parts + 1) * SPACING) / 2
  const cz = ((dates + 1) * SPACING) / 2
  if (target === '3d') {
    camera = perspectiveCamera
    positionCameraInitial()
    controls.enableRotate = true
  } else {
    camera = orthoCamera
    orthoCamera.position.set(cx, 250, cz)
    orthoCamera.up.set(0, 0, -1)
    orthoCamera.lookAt(cx, 0, cz)
    orthoCamera.zoom = 0.45
    orthoCamera.updateProjectionMatrix()
    controls.enableRotate = false
    controls.target.set(cx, 0, cz)
  }
  controls.object = camera
  controls.update()
}

async function toggleFullscreen() {
  const container = canvasContainer.value
  if (!container) return
  try {
    if (!document.fullscreenElement) {
      await container.requestFullscreen()
      isFullscreen.value = true
    } else {
      await document.exitFullscreen()
      isFullscreen.value = false
    }
  } catch (e) { console.error(e) }
}
function handleFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
  setTimeout(updateRendererSize, 50)
}

onMounted(async () => {
  await store.fetchProjection()
  initThree()
  buildScene()
  positionCameraInitial()

  if (canvasContainer.value) {
    resizeObserver = new ResizeObserver(updateRendererSize)
    resizeObserver.observe(canvasContainer.value)
  }
  document.addEventListener('fullscreenchange', handleFullscreenChange)
})

watch(() => store.projections, () => {
  buildScene()
  positionCameraInitial()
})
watch(() => store.showActualSlice, applySliceVisibility)
watch(() => store.showExpectedSlice, applySliceVisibility)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  resizeObserver?.disconnect()
  if (renderer) {
    renderer.domElement.removeEventListener('click', onClick)
    renderer.dispose()
    renderer.domElement.remove()
  }
  if (labelRenderer) labelRenderer.domElement.remove()
  controls?.dispose()
  clearSceneObjects()
})
</script>

<template>
  <div class="scene-wrap">
    <div ref="canvasContainer" class="canvas"></div>

    <div class="scene-controls">
      <button class="btn btn-icon" :class="{ 'is-active': isFullscreen }" :title="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'" @click="toggleFullscreen">
        <svg v-if="!isFullscreen" width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M1 5V1h4v1H2v3H1zm0 6v4h4v-1H2v-3H1zm10 4h4v-4h-1v3h-3v1zm4-14h-4v1h3v3h1V1z"/></svg>
        <svg v-else width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d="M5 1H1v1h3v3h1V1zm6 0v4h1V2h3V1h-4zM1 11v4h4v-1H2v-3H1zm14 0h-1v3h-3v1h4v-4z"/></svg>
      </button>
      <button class="btn btn-icon" :class="{ 'is-active': currentView === '3d' }" title="Isometric view" @click="switchView('3d')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>
        </svg>
      </button>
      <button class="btn btn-icon" :class="{ 'is-active': currentView === 'top' }" title="Top-down view" @click="switchView('top')">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="1"/>
        </svg>
      </button>
    </div>

    <div class="slice-toggles">
      <label class="toggle">
        <input type="checkbox" v-model="store.showActualSlice" />
        <span class="toggle-dot red"></span>
        Target min/max
      </label>
      <label class="toggle">
        <input type="checkbox" v-model="store.showExpectedSlice" />
        <span class="toggle-dot blue"></span>
        Expected min/max
      </label>
    </div>

    <div class="legend">
      <span class="legend-title">Inventory state</span>
      <span class="swatch stockout"></span><span>Stockout</span>
      <span class="swatch low"></span><span>Below floor</span>
      <span class="swatch healthy"></span><span>In band</span>
      <span class="swatch over"></span><span>Over cap</span>
    </div>

    <ContributorsPanel
      v-if="store.selection"
      :selection="store.selection"
      :contributors="store.contributors"
      :loading="store.contributorsLoading"
      @close="store.select(null)"
    />
  </div>
</template>

<style lang="scss" scoped>
.scene-wrap {
  position: relative;
  width: 100%;
  height: calc(100vh - 60px - 32px - 3rem);
  background: #fff;
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-md);
  overflow: hidden;
  box-shadow: var(--bridge-elev-1);
}
.canvas { position: absolute; inset: 0; }

.scene-controls {
  position: absolute;
  bottom: 16px;
  left: 16px;
  display: flex;
  gap: 4px;
  z-index: 5;
}

.slice-toggles {
  position: absolute;
  top: 16px;
  left: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-sm);
  box-shadow: var(--bridge-elev-1);
  padding: 8px 12px;
  z-index: 5;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--bridge-forged-steel);
}
.toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}
.toggle input { accent-color: var(--bridge-primary); }
.toggle-dot {
  width: 10px; height: 10px;
  border-radius: 50%;
  &.red { background: var(--bridge-error); }
  &.blue { background: var(--bridge-primary); }
}

.legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-sm);
  box-shadow: var(--bridge-elev-1);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--bridge-forged-steel);
  z-index: 5;
}
.legend-title { letter-spacing: 0.04em; text-transform: uppercase; font-size: 0.6875rem; color: var(--bridge-text-muted); margin-right: 4px; }
.swatch { width: 10px; height: 10px; border-radius: 2px; }
.swatch.stockout { background: #d7263d; }
.swatch.low { background: #e79a17; }
.swatch.healthy { background: #23d160; }
.swatch.over { background: #2563eb; }

:deep(.scene-label) {
  font-family: var(--bridge-font);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}
:deep(.scene-label.plaque) {
  font-size: 11px;
  font-weight: 600;
  color: #1f2937;
  background: rgba(255, 255, 255, 0.85);
  padding: 1px 6px;
  border-radius: 3px;
}
:deep(.scene-label.value) {
  font-size: 11px;
  font-weight: 500;
  color: #6b7280;
}
:deep(.scene-label.title) {
  font-size: 13px;
  font-weight: 700;
  color: #133164;
  letter-spacing: 0.01em;
}
</style>
