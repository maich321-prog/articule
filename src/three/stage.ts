// Une seule scène 3D pour toute l'app : l'écran qui en a besoin y accroche le canvas et choisit l'animation.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CLIPS, poseClip, type Clip } from './clips'
import { createRig, resetPose, type Rig, type S } from './rig'

export type View = 'face' | 'profil' | 'trois-quarts'

export interface PlayOptions {
  side: S
  /** Donné par l'écran (tours comptés) : la position suit le compteur. Sinon l'animation tourne seule. */
  progress?: number
  /** Animation arrêtée (minuteur en pause, moins d'animations demandé). */
  holdStill?: boolean
}

export interface MountOptions {
  /** Plus petit = bonhomme plus grand (1 = plein écran de séance). */
  scale?: number
  /** Décalage vers le haut, en part de la hauteur (le texte est en bas). */
  lift?: number
  /** Tourner au doigt. Non sur l'accueil : le doigt fait défiler la page. */
  interactive?: boolean
  /** Le doigt tourne autour, sans pencher la vue : glisser vers le haut ou le bas reste libre pour l'écran. */
  lockTilt?: boolean
}

export interface Stage {
  mount(el: HTMLElement, opts?: MountOptions): void
  unmount(el: HTMLElement): void
  play(clipId: string, opts: PlayOptions): void
  /** Tourner : face, puis profil, puis la vue d'origine. */
  nextView(): View
  resetView(): void
  /** Appelé si le téléphone retire la 3D (contexte perdu). */
}

const COLORS = { figure: '#F2EFF9', joint: '#9893C4', accent: '#FF8C69' }
const DEFAULT_TARGET = new THREE.Vector3(0, 0.88, 0)
const DEFAULT_DIR = new THREE.Vector3(-3.3, 1.12, 6.9).normalize()
const DEFAULT_DIST = 7.75
const LOW_TARGET = new THREE.Vector3(0, 0.42, 0.15)

let stage: Stage | null | undefined
/** iOS retire souvent le contexte 3D d'une app mise de côté ; three.js le reconstruit quand il revient. */
let lostNow = false
const changeListeners = new Set<() => void>()
const changed = () => changeListeners.forEach((cb) => cb())

/** Prévient quand la scène disparaît (contexte perdu) ou revient. Renvoie de quoi se désabonner. */
export function onStageChange(cb: () => void): () => void {
  changeListeners.add(cb)
  return () => changeListeners.delete(cb)
}

function webglOk(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** La scène (créée au premier appel), ou null si le téléphone n'a pas de 3D. */
export function getStage(): Stage | null {
  if (stage === undefined) stage = webglOk() ? createStage() : null
  return lostNow ? null : stage
}

function createStage(): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const canvas = renderer.domElement
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  // Pincer à deux doigts : rapprocher ou éloigner le bonhomme.
  controls.enableZoom = true
  controls.zoomSpeed = 1.1
  controls.zoomToCursor = true // on zoome vers l'endroit pincé (le cou, la hanche…)
  controls.enableDamping = true
  controls.minDistance = 1.4
  controls.maxDistance = 10
  controls.minPolarAngle = 0.12
  controls.maxPolarAngle = Math.PI / 2 + 0.02

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.5))
  const sun = new THREE.DirectionalLight(0xffffff, 2.0)
  sun.position.set(2.5, 5, 3.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1.5, near: 0.5, far: 15 })
  sun.shadow.radius = 6
  scene.add(sun)
  const rim = new THREE.DirectionalLight(0xffffff, 0.6)
  rim.position.set(-3, 2.5, -3)
  scene.add(rim)

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.35 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.79, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 }))
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.002
  scene.add(ring)

  const rig: Rig = createRig(COLORS)
  scene.add(rig.root)
  for (const p of Object.values(rig.props)) scene.add(p)

  const accent = new THREE.MeshBasicMaterial({ color: COLORS.accent })
  const trailMat = new THREE.MeshBasicMaterial({ color: COLORS.accent, transparent: true, opacity: 0.55 })
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 20, 14), accent)
  scene.add(dot)
  let trail: THREE.Mesh | null = null

  let clip: Clip | null = null
  let side: S = -1
  let opts: PlayOptions = { side: -1 }
  let trailKey = ''
  let t = 0
  let host: HTMLElement | null = null
  let raf = 0
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  // Vue : position de caméra visée, atteinte en douceur.
  let viewIdx = 2
  let mountOpts: Required<MountOptions> = { scale: 1, lift: 0.07, interactive: true, lockTilt: false }
  const goal = { target: DEFAULT_TARGET.clone(), dir: DEFAULT_DIR.clone(), dist: DEFAULT_DIST, until: 0 }

  function frameFor(c: Clip | null) {
    const k = mountOpts.scale
    if (c?.focus) return { target: new THREE.Vector3(...c.focus.target), dist: c.focus.distance * k }
    if (c?.low) return { target: LOW_TARGET.clone(), dist: 6.4 * k }
    return { target: DEFAULT_TARGET.clone(), dist: DEFAULT_DIST * k }
  }
  const homeDir = () => (clip?.camera ? new THREE.Vector3(...clip.camera).normalize() : DEFAULT_DIR.clone())
  function aim(dir: THREE.Vector3, immediate = false, keepZoom = false) {
    const f = frameFor(clip)
    goal.target.copy(f.target)
    // « Tourner » garde le zoom choisi au pincement ; un nouveau mouvement repart du cadrage normal.
    goal.dist = keepZoom ? camera.position.distanceTo(controls.target) : f.dist
    goal.dir.copy(dir).normalize()
    const tilt = Math.acos(THREE.MathUtils.clamp(goal.dir.y, -1, 1))
    controls.minPolarAngle = mountOpts.lockTilt ? tilt : 0.12
    controls.maxPolarAngle = mountOpts.lockTilt ? tilt : Math.PI / 2 + 0.02
    goal.until = immediate ? 0 : performance.now() + 700
    if (immediate) place(1)
  }
  function place(k: number) {
    controls.target.lerp(goal.target, k)
    const cur = camera.position.clone().sub(controls.target)
    const d = cur.length() + (goal.dist - cur.length()) * k
    const dir = cur.normalize().lerp(goal.dir, k).normalize()
    camera.position.copy(controls.target).addScaledVector(dir, d)
    controls.update()
  }

  function buildTrail() {
    const key = `${clip?.id}:${side}`
    if (key === trailKey) return
    trailKey = key
    if (trail) {
      scene.remove(trail)
      trail.geometry.dispose()
      trail = null
    }
    dot.visible = !!clip?.trail
    if (!clip?.trail) return
    const pts: THREE.Vector3[] = []
    for (let k = 0; k <= 120; k++) {
      poseClip(rig, clip, side, k / 120)
      pts.push(clip.trail(rig, side).getWorldPosition(new THREE.Vector3()))
    }
    trail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, clip.loops), 240, 0.007, 8, clip.loops), trailMat)
    scene.add(trail)
  }

  function fit() {
    if (!host) return
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Le bonhomme un peu plus haut que le centre : le texte est en bas de l'écran.
    camera.setViewOffset(w, h, 0, h * mountOpts.lift, w, h)
    camera.updateProjectionMatrix()
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null

  const clock = new THREE.Clock()
  function frame() {
    raf = 0
    if (!host || document.hidden) return
    const dt = Math.min(clock.getDelta(), 0.1)
    if (clip) {
      let p: number
      if (opts.progress !== undefined) p = opts.progress
      else if (opts.holdStill || reduced) p = 0.35
      else {
        t += dt
        p = (t % clip.period) / clip.period
      }
      buildTrail()
      poseClip(rig, clip, side, p)
      if (clip.trail) dot.position.copy(clip.trail(rig, side).getWorldPosition(new THREE.Vector3()))
    }
    if (goal.until > performance.now()) place(0.12)
    controls.update()
    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (!raf && host && !document.hidden) {
      clock.getDelta()
      raf = requestAnimationFrame(frame)
    }
  }
  document.addEventListener('visibilitychange', wake)
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault() // permet à three.js de reconstruire le contexte quand iOS le rend
    lostNow = true
    changed()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lostNow = false
    changed()
  })

  resetPose(rig)
  aim(DEFAULT_DIR, true)

  return {
    mount(el, o = {}) {
      host = el
      mountOpts = { scale: 1, lift: 0.07, interactive: true, lockTilt: false, ...o }
      controls.enabled = mountOpts.interactive
      canvas.style.touchAction = mountOpts.interactive ? 'none' : 'auto'
      el.appendChild(canvas)
      aim(homeDir(), true)
      ro?.observe(el)
      fit()
      wake()
    },
    unmount(el) {
      if (host !== el) return
      ro?.unobserve(el)
      canvas.remove()
      host = null
    },
    play(id, o) {
      const c = CLIPS[id] ?? null
      const changed = c !== clip
      clip = c
      side = o.side
      opts = o
      if (changed) {
        t = 0
        viewIdx = 2
        aim(homeDir(), true)
      }
      wake()
    },
    nextView() {
      viewIdx = (viewIdx + 1) % 3
      const views: View[] = ['face', 'profil', 'trois-quarts']
      const v = views[viewIdx]
      aim(v === 'face' ? new THREE.Vector3(0, 0.12, 1) : v === 'profil' ? new THREE.Vector3(-side, 0.12, 0) : homeDir(), false, true)
      return v
    },
    resetView() {
      viewIdx = 2
      aim(homeDir())
    },
  }
}
