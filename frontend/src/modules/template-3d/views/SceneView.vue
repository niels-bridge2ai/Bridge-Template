<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import * as THREE from 'three'
import { useSceneStore } from '../store.js'
import DetailPanel from '../components/DetailPanel.vue'

const store = useSceneStore()
const canvasContainer = ref<HTMLDivElement>()
let renderer: THREE.WebGLRenderer | undefined
let scene: THREE.Scene | undefined
let camera: THREE.PerspectiveCamera | undefined
let raf = 0
const meshById = new Map<string, THREE.Mesh>()

function initThree() {
  const container = canvasContainer.value
  if (!container) return
  const width = container.clientWidth
  const height = container.clientHeight

  scene = new THREE.Scene()
  scene.background = new THREE.Color('#e2e8f0')

  camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
  camera.position.set(0, 5, 8)
  camera.lookAt(0, 0, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(width, height)
  container.appendChild(renderer.domElement)

  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const dir = new THREE.DirectionalLight(0xffffff, 0.8)
  dir.position.set(5, 10, 7)
  scene.add(dir)

  const grid = new THREE.GridHelper(20, 20, 0x94a3b8, 0xcbd5e1)
  scene.add(grid)

  renderer.domElement.addEventListener('click', onClick)

  animate()
}

function animate() {
  raf = requestAnimationFrame(animate)
  if (renderer && scene && camera) renderer.render(scene, camera)
}

function syncObjects() {
  if (!scene) return
  meshById.forEach((m) => scene!.remove(m))
  meshById.clear()
  for (const obj of store.objects) {
    const geo = new THREE.BoxGeometry(1, 1, 1)
    const mat = new THREE.MeshStandardMaterial({ color: obj.color })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(obj.position[0], obj.position[1] + 0.5, obj.position[2])
    mesh.userData.id = obj.id
    scene.add(mesh)
    meshById.set(obj.id, mesh)
  }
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

onMounted(async () => {
  await store.fetchScene()
  initThree()
  syncObjects()
})

watch(() => store.objects, syncObjects)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  if (renderer) {
    renderer.domElement.removeEventListener('click', onClick)
    renderer.dispose()
    renderer.domElement.remove()
  }
  meshById.clear()
})
</script>

<template>
  <div class="scene-wrap">
    <div ref="canvasContainer" class="canvas"></div>
    <DetailPanel v-if="store.selected" :object="store.selected" @close="store.select(null)" />
  </div>
</template>

<style lang="scss" scoped>
.scene-wrap { position: relative; width: 100%; height: calc(100vh - 56px - 32px - 3rem); }
.canvas { width: 100%; height: 100%; }
</style>
