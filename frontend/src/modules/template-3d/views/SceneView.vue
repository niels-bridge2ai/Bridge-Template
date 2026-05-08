<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { useSceneStore } from '../store.js'
import DetailPanel from '../components/DetailPanel.vue'

const store = useSceneStore()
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

const meshById = new Map<string, THREE.Mesh>()
const sceneObjects: THREE.Object3D[] = []

const SPACING = 8
const BOX_SIZE = 3
const MAX_HEIGHT = 40 // value 100 → 40 units tall

// Viridis colour stops (matching Core's utilization legend)
const VIRIDIS = [
  [0x44, 0x01, 0x54],
  [0x48, 0x28, 0x78],
  [0x3e, 0x49, 0x89],
  [0x31, 0x68, 0x8e],
  [0x26, 0x82, 0x8e],
  [0x1f, 0x9e, 0x89],
  [0x35, 0xb7, 0x79],
  [0x6e, 0xce, 0x58],
  [0xb5, 0xde, 0x2b],
  [0xfd, 0xe7, 0x25]
]

function viridis(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  const scaled = clamped * (VIRIDIS.length - 1)
  const i = Math.floor(scaled)
  const f = scaled - i
  const a = VIRIDIS[i]
  const b = VIRIDIS[Math.min(VIRIDIS.length - 1, i + 1)]
  const r = Math.round(a[0] + (b[0] - a[0]) * f)
  const g = Math.round(a[1] + (b[1] - a[1]) * f)
  const bl = Math.round(a[2] + (b[2] - a[2]) * f)
  return (r << 16) | (g << 8) | bl
}

function formatDateShort(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function makeLabel(text: string, kind: 'value' | 'title' | 'plaque'): CSS2DObject {
  const div = document.createElement('div')
  div.className = `scene-label ${kind}`
  div.textContent = text
  return new CSS2DObject(div)
}

function initThree() {
  const container = canvasContainer.value
  if (!container) return
  const w = container.clientWidth
  const h = container.clientHeight
  const aspect = w / h

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0xffffff)
  scene.fog = null

  perspectiveCamera = new THREE.PerspectiveCamera(45, aspect, 0.1, 1000)
  orthoCamera = new THREE.OrthographicCamera(-50 * aspect, 50 * aspect, 50, -50, 1, 1000)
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

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.55))

  const dir = new THREE.DirectionalLight(0xffffff, 0.5)
  dir.position.set(40, 120, 60)
  dir.castShadow = true
  dir.shadow.mapSize.set(1024, 1024)
  dir.shadow.camera.near = 10
  dir.shadow.camera.far = 300
  dir.shadow.camera.left = -120
  dir.shadow.camera.right = 120
  dir.shadow.camera.top = 120
  dir.shadow.camera.bottom = -120
  scene.add(dir)
  scene.add(dir.target)

  const fill = new THREE.DirectionalLight(0xffffff, 0.25)
  fill.position.set(-40, 80, -40)
  scene.add(fill)

  // Ground (shadow-only)
  const groundGeo = new THREE.PlaneGeometry(500, 500)
  const groundMat = new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.12 })
  const ground = new THREE.Mesh(groundGeo, groundMat)
  ground.rotation.x = -Math.PI / 2
  ground.position.set(250, 0, 250)
  ground.receiveShadow = true
  scene.add(ground)

  // Subtle grid
  const gridSize = 400
  const divisions = Math.floor(gridSize / SPACING)
  const grid = new THREE.GridHelper(gridSize, divisions, 0x999999, 0x999999)
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.25
  grid.position.set(gridSize / 2, 0, gridSize / 2)
  scene.add(grid)

  renderer.domElement.addEventListener('click', onClick)

  positionCameraInitial()
  animate()
}

function positionCameraInitial() {
  const samples = store.samples.length
  const dates = store.dates.length
  if (!samples || !dates) return
  const cx = ((samples + 1) * SPACING) / 2
  const cz = ((dates + 1) * SPACING) / 2

  if (perspectiveCamera) {
    const dist = Math.max(samples, dates) * SPACING * 0.9 + 30
    perspectiveCamera.position.set(cx + dist * 0.5, dist * 0.7, cz + dist * 0.9)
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
  meshById.clear()
}

function buildScene() {
  if (!scene) return
  clearSceneObjects()
  const samples = store.samples
  const dates = store.dates
  if (!samples.length || !dates.length) return

  // Bars
  for (const obj of store.objects) {
    const sIdx = samples.findIndex((s) => s.id === obj.sampleId)
    const dIdx = dates.findIndex((d) => d === obj.date)
    if (sIdx === -1 || dIdx === -1) continue

    const x = (sIdx + 1) * SPACING
    const z = (dIdx + 1) * SPACING
    const height = Math.max(0.4, (obj.value / 100) * MAX_HEIGHT)

    const geo = new THREE.BoxGeometry(BOX_SIZE, height, BOX_SIZE)
    const mat = new THREE.MeshStandardMaterial({
      color: viridis(obj.value / 100),
      roughness: 0.55,
      metalness: 0.05
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(x, height / 2, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.userData = { id: obj.id }
    scene.add(mesh)
    sceneObjects.push(mesh)
    meshById.set(obj.id, mesh)
  }

  // Sample labels (X axis, front edge at z = -SPACING/2)
  for (let i = 0; i < samples.length; i++) {
    const x = (i + 1) * SPACING
    const lbl = makeLabel(samples[i].label, 'plaque')
    lbl.position.set(x, 0, -SPACING * 0.7)
    scene.add(lbl)
    sceneObjects.push(lbl)
  }

  // Date labels (Z axis, left edge at x = -SPACING/2)
  for (let i = 0; i < dates.length; i++) {
    const z = (i + 1) * SPACING
    const lbl = makeLabel(formatDateShort(dates[i]), 'plaque')
    lbl.position.set(-SPACING * 0.7, 0, z)
    scene.add(lbl)
    sceneObjects.push(lbl)
  }

  // Y axis percentage labels (0, 25, 50, 75, 100)
  for (let p = 0; p <= 100; p += 25) {
    const lbl = makeLabel(`${p}%`, 'value')
    lbl.position.set(-SPACING * 0.7, (p / 100) * MAX_HEIGHT, -SPACING * 0.7)
    scene.add(lbl)
    sceneObjects.push(lbl)
  }

  // Axis title labels
  const offset = SPACING * 2.5
  const samplesTitle = makeLabel('Samples →', 'title')
  samplesTitle.position.set(((samples.length + 1) * SPACING) / 2, 0, -offset)
  scene.add(samplesTitle)
  sceneObjects.push(samplesTitle)

  const datesTitle = makeLabel('Dates →', 'title')
  datesTitle.position.set(-offset, 0, ((dates.length + 1) * SPACING) / 2)
  scene.add(datesTitle)
  sceneObjects.push(datesTitle)

  const yTitle = makeLabel('Utilization (%) ↑', 'title')
  yTitle.position.set(-offset, MAX_HEIGHT / 2, -offset)
  scene.add(yTitle)
  sceneObjects.push(yTitle)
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
  const hits = ray.intersectObjects([...meshById.values()])
  if (hits.length > 0) {
    const id = hits[0].object.userData.id
    const found = store.objects.find((o) => o.id === id) ?? null
    store.select(found)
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
  const samples = store.samples.length
  const dates = store.dates.length
  const cx = ((samples + 1) * SPACING) / 2
  const cz = ((dates + 1) * SPACING) / 2

  if (target === '3d') {
    camera = perspectiveCamera
    positionCameraInitial()
    controls.enableRotate = true
  } else {
    camera = orthoCamera
    orthoCamera.position.set(cx, 200, cz)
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
  } catch (e) {
    console.error(e)
  }
}

function handleFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
  setTimeout(updateRendererSize, 50)
}

onMounted(async () => {
  await store.fetchScene()
  initThree()
  buildScene()
  positionCameraInitial()

  if (canvasContainer.value) {
    resizeObserver = new ResizeObserver(updateRendererSize)
    resizeObserver.observe(canvasContainer.value)
  }
  document.addEventListener('fullscreenchange', handleFullscreenChange)
})

watch(() => store.objects, () => {
  buildScene()
  positionCameraInitial()
})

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
  meshById.clear()
})
</script>

<template>
  <div class="scene-wrap">
    <div ref="canvasContainer" class="canvas"></div>

    <div class="scene-controls">
      <button
        class="btn btn-icon"
        :class="{ 'is-active': isFullscreen }"
        :title="isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'"
        @click="toggleFullscreen"
      >
        <svg v-if="!isFullscreen" width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M1 5V1h4v1H2v3H1zm0 6v4h4v-1H2v-3H1zm10 4h4v-4h-1v3h-3v1zm4-14h-4v1h3v3h1V1z"/>
        </svg>
        <svg v-else width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <path d="M5 1H1v1h3v3h1V1zm6 0v4h1V2h3V1h-4zM1 11v4h4v-1H2v-3H1zm14 0h-1v3h-3v1h4v-4z"/>
        </svg>
      </button>
      <button
        class="btn btn-icon"
        :class="{ 'is-active': currentView === '3d' }"
        title="Isometric view"
        @click="switchView('3d')"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2L2 7l10 5 10-5-10-5z"/>
          <path d="M2 17l10 5 10-5"/>
          <path d="M2 12l10 5 10-5"/>
        </svg>
      </button>
      <button
        class="btn btn-icon"
        :class="{ 'is-active': currentView === 'top' }"
        title="Top-down view"
        @click="switchView('top')"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="4" y="4" width="16" height="16" rx="1"/>
          <path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>
          <circle cx="12" cy="12" r="1"/>
        </svg>
      </button>
    </div>

    <div class="color-legend">
      <span class="legend-title">Utilization</span>
      <span class="legend-tick">0%</span>
      <div class="legend-gradient"></div>
      <span class="legend-tick">100%</span>
    </div>

    <DetailPanel v-if="store.selected" :object="store.selected" @close="store.select(null)" />
  </div>
</template>

<style lang="scss" scoped>
.scene-wrap {
  position: relative;
  width: 100%;
  height: calc(100vh - 60px - 32px - 3rem);
  background: #fff;
  border-radius: var(--bridge-radius-md);
  border: 1px solid var(--bridge-border);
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

.color-legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid var(--bridge-border);
  border-radius: var(--bridge-radius-sm);
  box-shadow: var(--bridge-elev-1);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--bridge-forged-steel);
  width: 280px;
  z-index: 5;
}
.legend-title { letter-spacing: 0.01em; }
.legend-tick { font-size: 0.75rem; color: var(--bridge-text-muted); }
.legend-gradient {
  flex: 1;
  height: 10px;
  border-radius: 2px;
  background: linear-gradient(
    to right,
    #440154, #482878, #3e4989, #31688e, #26828e,
    #1f9e89, #35b779, #6ece58, #b5de2b, #fde725
  );
}

:deep(.scene-label) {
  font-family: var(--bridge-font);
  white-space: nowrap;
  pointer-events: none;
  user-select: none;
}
:deep(.scene-label.plaque) {
  font-size: 12px;
  font-weight: 500;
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
