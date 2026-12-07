// Le bonhomme d'Articule : formes simples, articulations visibles. Il regarde vers +z ; sa gauche est +x.
// Chaque articulation est un groupe qu'on fait tourner (quaternion). Repris de Maquettes/Articule/prototype.html.
import * as THREE from 'three'

export type S = 1 | -1 // 1 = gauche, -1 = droite

export interface Arm { scapula: THREE.Group; shoulder: THREE.Group; elbow: THREE.Group; wrist: THREE.Group; tip: THREE.Group }
export interface Leg { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group; bigToe: THREE.Group; toes: THREE.Group; toeTip: THREE.Group }

export interface Rig {
  root: THREE.Group
  pelvis: THREE.Group
  spineLow: THREE.Group
  spineHigh: THREE.Group
  neck: THREE.Group
  head: THREE.Group
  nose: THREE.Object3D
  arms: Record<S, Arm>
  legs: Record<S, Leg>
  props: { pole: THREE.Mesh; cushion: THREE.Mesh; wall: THREE.Mesh; mat: THREE.Mesh }
  materials: { body: THREE.MeshStandardMaterial; joint: THREE.MeshStandardMaterial }
}

export const D = Math.PI / 180
/** Rotation en degrés (ordre XYZ). x négatif = vers l'avant pour un membre qui pend ; z = écarter ; y = tourner. */
export const Q = (x = 0, y = 0, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D, y * D, z * D, 'XYZ'))
export const mul = (...qs: THREE.Quaternion[]) => qs.reduce((a, b) => a.multiply(b), new THREE.Quaternion())
export const I = () => new THREE.Quaternion()

/** Interpolation presque linéaire entre images clés (« millimètre par millimètre »). */
function track<T>(keys: T[], p: number) {
  const n = keys.length - 1
  const f = Math.min(Math.max(p, 0), 0.99999) * n
  const i = Math.floor(f)
  const u = f - i
  const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65
  return { e, a: keys[i], b: keys[i + 1] }
}
export const slerpKeys = (qs: THREE.Quaternion[], p: number) => {
  const { e, a, b } = track(qs, p)
  return a.clone().slerp(b, e)
}
export const lerpKeys = (vs: number[], p: number) => {
  const { e, a, b } = track(vs, p)
  return a + (b - a) * e
}
/** Va-et-vient doux 0 → 1 → 0. */
export const there = (p: number) => (1 - Math.cos(p * 2 * Math.PI)) / 2

export function createRig(colors: { figure: string; joint: string }): Rig {
  const body = new THREE.MeshStandardMaterial({ color: colors.figure, roughness: 0.55 })
  const joint = new THREE.MeshStandardMaterial({ color: colors.joint, roughness: 0.5 })
  const capsule = (r: number, len: number) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len - 2 * r), 8, 18), body)
    m.castShadow = true
    return m
  }
  const ball = (r: number, mat = joint) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), mat)
    m.castShadow = true
    return m
  }
  const grp = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }

  const root = new THREE.Group()
  const pelvis = grp(root, 0, 0.98, 0)
  {
    const m = ball(1, body)
    m.scale.set(0.145, 0.095, 0.095)
    pelvis.add(m)
  }
  const spineLow = grp(pelvis, 0, 0.06, 0)
  {
    const a = capsule(0.11, 0.24)
    a.position.y = 0.11
    a.scale.set(1.02, 1, 0.76)
    spineLow.add(a)
  }
  const spineHigh = grp(spineLow, 0, 0.22, 0)
  {
    const c = ball(1, body)
    c.scale.set(0.165, 0.145, 0.1)
    c.position.y = 0.15
    spineHigh.add(c)
    const w = ball(0.035)
    w.position.set(0, -0.005, -0.06)
    spineHigh.add(w)
  }
  const neck = grp(spineHigh, 0, 0.3, 0)
  {
    const n = capsule(0.045, 0.1)
    n.position.y = 0.04
    neck.add(n)
  }
  const head = grp(neck, 0, 0.1, 0)
  {
    const h = ball(1, body)
    h.scale.set(0.095, 0.115, 0.105)
    h.position.y = 0.1
    head.add(h)
  }
  const nose = ball(0.018)
  nose.position.set(0, 0.1, 0.1)
  head.add(nose)

  const arm = (s: S): Arm => {
    const scapula = grp(spineHigh, s * 0.08, 0.2, -0.02)
    const shoulder = grp(scapula, s * 0.11, 0.03, 0.02)
    shoulder.add(ball(0.05))
    const up = capsule(0.048, 0.29)
    up.position.y = -0.145
    shoulder.add(up)
    const elbow = grp(shoulder, 0, -0.29, 0)
    elbow.add(ball(0.042))
    const fo = capsule(0.04, 0.26)
    fo.position.y = -0.13
    elbow.add(fo)
    const wrist = grp(elbow, 0, -0.27, 0)
    wrist.add(ball(0.03))
    const hand = ball(1, body)
    hand.scale.set(0.04, 0.06, 0.025)
    hand.position.y = -0.05
    wrist.add(hand)
    const thumb = capsule(0.012, 0.05)
    thumb.position.set(-s * 0.03, -0.03, 0.012)
    thumb.rotation.z = s * 0.5
    wrist.add(thumb)
    const tip = grp(wrist, 0, -0.1, 0)
    return { scapula, shoulder, elbow, wrist, tip }
  }
  const leg = (s: S): Leg => {
    const hip = grp(pelvis, s * 0.095, -0.04, 0)
    hip.add(ball(0.07))
    const th = capsule(0.068, 0.44)
    th.position.y = -0.22
    hip.add(th)
    const knee = grp(hip, 0, -0.44, 0)
    knee.add(ball(0.055))
    const sh = capsule(0.052, 0.42)
    sh.position.y = -0.21
    knee.add(sh)
    const ankle = grp(knee, 0, -0.42, 0)
    ankle.add(ball(0.04))
    const ft = capsule(0.042, 0.17)
    ft.rotation.x = Math.PI / 2
    ft.position.set(0, -0.04, 0.04)
    ankle.add(ft)
    // Orteils : le gros (côté intérieur) et les 4 petits, articulés à l'avant du pied.
    const bigToe = grp(ankle, -s * 0.018, -0.05, 0.12)
    {
      const t = capsule(0.016, 0.06)
      t.rotation.x = Math.PI / 2
      t.position.z = 0.03
      bigToe.add(t)
    }
    const toes = grp(ankle, s * 0.02, -0.055, 0.115)
    {
      const t = capsule(0.014, 0.05)
      t.rotation.x = Math.PI / 2
      t.scale.set(1.6, 1, 1)
      t.position.z = 0.025
      toes.add(t)
    }
    const toeTip = grp(ankle, 0, -0.05, 0.19)
    return { hip, knee, ankle, bigToe, toes, toeTip }
  }

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.3, 12), joint)
  pole.castShadow = true
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 32), joint)
  cushion.castShadow = true
  cushion.receiveShadow = true
  const wall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.9, 0.04), new THREE.MeshStandardMaterial({ color: colors.joint, roughness: 0.9, transparent: true, opacity: 0.35 }))
  wall.receiveShadow = true
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.012, 1.8), new THREE.MeshStandardMaterial({ color: colors.joint, roughness: 0.9, transparent: true, opacity: 0.45 }))
  mat.receiveShadow = true

  return {
    root, pelvis, spineLow, spineHigh, neck, head, nose,
    arms: { 1: arm(1), [-1]: arm(-1) } as Record<S, Arm>,
    legs: { 1: leg(1), [-1]: leg(-1) } as Record<S, Leg>,
    props: { pole, cushion, wall, mat },
    materials: { body, joint },
  }
}

/** Position debout neutre, accessoires cachés. */
export function resetPose(r: Rig): void {
  r.root.position.set(0, 0, 0)
  r.root.quaternion.identity()
  r.pelvis.position.set(0, 0.98, 0)
  for (const g of [r.pelvis, r.spineLow, r.spineHigh, r.neck, r.head]) g.quaternion.identity()
  for (const s of [1, -1] as S[]) {
    const a = r.arms[s]
    a.scapula.position.set(s * 0.08, 0.2, -0.02)
    a.scapula.quaternion.identity()
    a.shoulder.quaternion.copy(Q(0, 0, s * 6))
    a.elbow.quaternion.copy(Q(-8))
    a.wrist.quaternion.identity()
    const l = r.legs[s]
    for (const g of [l.hip, l.knee, l.ankle, l.bigToe, l.toes]) g.quaternion.identity()
  }
  for (const p of Object.values(r.props)) p.visible = false
}

/** Mains sur les hanches (les deux bras). */
export function handsOnHips(r: Rig): void {
  for (const t of [1, -1] as S[]) {
    const a = r.arms[t]
    a.shoulder.quaternion.copy(mul(Q(0, 0, t * 38), Q(0, t * -70)))
    a.elbow.quaternion.copy(Q(-105))
  }
}
