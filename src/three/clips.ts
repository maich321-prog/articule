// Une animation par exercice et par test du bilan. Chacune décrit une position pour p entre 0 et 1.
// Les mouvements suivent le texte des fiches (src/library/mobility.ts).
import * as THREE from 'three'
import { D, handsOnHips, I, lerpKeys, mul, Q, resetPose, slerpKeys, there, type Leg, type Rig, type S } from './rig'

export interface Clip {
  id: string
  /** Secondes par boucle quand l'animation tourne seule (minuteur, tests). */
  period: number
  /** Position de départ = position d'arrivée. */
  loops: boolean
  /** Combien de répétitions comptées tiennent dans une boucle (90/90 : 2 transitions). */
  repsPerLoop?: number
  pose(r: Rig, s: S, p: number): void
  /** Le point dont on dessine le chemin (trace corail). */
  trail?: (r: Rig, s: S) => THREE.Object3D
  /** Petits mouvements : la caméra se rapproche. */
  focus?: { target: [number, number, number]; distance: number }
  /** Caméra basse (au sol). */
  low?: boolean
  /** Direction de départ de la caméra (vers le bonhomme), si la vue 3/4 cache le mouvement. */
  camera?: [number, number, number]
}

/** Pose un clip proprement (position neutre d'abord) et met à jour les positions dans l'espace. */
export function poseClip(r: Rig, clip: Clip, s: S, p: number): void {
  resetPose(r)
  clip.pose(r, s, p)
  r.root.updateMatrixWorld(true)
}

const turn = (p: number) => p * 2 * Math.PI
const other = (s: S) => -s as S

// ---------- Positions de base ----------

/** Assis au sol, la jambe s tenue sous la cuisse (genou, cheville). */
function seatedHold(r: Rig, s: S, knee: number, tibiaRot = 0) {
  r.pelvis.position.set(0, 0.13, -0.05)
  r.spineLow.quaternion.copy(Q(-6))
  r.spineHigh.quaternion.copy(Q(14))
  r.neck.quaternion.copy(Q(12))
  const l = r.legs[s]
  l.hip.quaternion.copy(mul(Q(0, s * 8), Q(-128)))
  l.knee.quaternion.copy(mul(Q(knee), Q(0, tibiaRot)))
  const o = r.legs[other(s)]
  o.hip.quaternion.copy(mul(Q(0, -s * 10), Q(-90)))
  o.knee.quaternion.copy(Q(4))
  // Le bras du même côté passe sous la cuisse, l'autre main sur le tibia.
  const a = r.arms[s]
  a.shoulder.quaternion.copy(mul(Q(-58), Q(0, 0, -s * 4)))
  a.elbow.quaternion.copy(Q(-62))
  const b = r.arms[other(s)]
  b.shoulder.quaternion.copy(mul(Q(-62), Q(0, 0, s * 18)))
  b.elbow.quaternion.copy(Q(-48))
}

/** 90/90 : la jambe s devant (rotation externe), l'autre sur le côté (rotation interne). */
const front90 = (s: S) => mul(Q(0, s * 38), Q(-90), Q(0, s * 90))
const side90 = (s: S) => mul(Q(0, s * 22), Q(0, 0, s * 88))
function seated90(r: Rig) {
  r.pelvis.position.set(0, 0.12, 0)
  r.spineLow.quaternion.copy(Q(4))
  for (const t of [1, -1] as S[]) {
    const a = r.arms[t]
    a.shoulder.quaternion.copy(mul(Q(-78), Q(0, 0, -t * 14)))
    a.elbow.quaternion.copy(Q(-28))
  }
}

/** Couché sur le côté, le côté s vers le haut, genoux pliés (livre ouvert). */
function sideLying(r: Rig, s: S) {
  r.root.quaternion.copy(Q(0, 0, s * 90))
  r.root.position.set(s * 1.33, 0.21, 0)
  r.props.mat.visible = true
  r.props.mat.position.set(0, 0.006, 0.15)
  r.props.mat.rotation.set(0, Math.PI / 2, 0)
  for (const t of [1, -1] as S[]) {
    r.legs[t].hip.quaternion.copy(Q(-88))
    r.legs[t].knee.quaternion.copy(Q(92))
    r.arms[t].shoulder.quaternion.copy(Q(-90))
    r.arms[t].elbow.quaternion.copy(Q(-4))
  }
  r.props.cushion.visible = true
  r.props.cushion.position.set(s * 0.35, 0.205, 0.44)
}

/** Fente vers le mur, genou de la jambe s qui avance (f = 0 → 1). */
function kneeToWall(r: Rig, s: S, f: number) {
  r.props.wall.visible = true
  r.props.wall.position.set(0, 0.95, 0.62)
  const a = -24 - 10 * f
  const k = 24 + 54 * f
  r.pelvis.position.set(0, 0.95 - 0.16 * f, 0.02 + 0.08 * f)
  r.spineLow.quaternion.copy(Q(8 + 4 * f))
  const l = r.legs[s]
  l.hip.quaternion.copy(Q(a))
  l.knee.quaternion.copy(Q(k))
  l.ankle.quaternion.copy(Q(-(a + k)))
  const b = r.legs[other(s)]
  const ba = 20 + 4 * f
  const bk = 8 + 24 * f
  b.hip.quaternion.copy(Q(ba))
  b.knee.quaternion.copy(Q(bk))
  b.ankle.quaternion.copy(Q(-(ba + bk) + 30))
  b.bigToe.quaternion.copy(Q(-30))
  b.toes.quaternion.copy(Q(-30))
  for (const t of [1, -1] as S[]) {
    r.arms[t].shoulder.quaternion.copy(mul(Q(-72 + 4 * f), Q(0, 0, t * 8)))
    r.arms[t].elbow.quaternion.copy(Q(-28 - 14 * f))
  }
}

function deepSquat(r: Rig, sway: number) {
  r.pelvis.position.set(sway * 0.06, 0.31, -0.16)
  r.spineLow.quaternion.copy(Q(34))
  r.spineHigh.quaternion.copy(Q(10))
  r.neck.quaternion.copy(Q(-22))
  for (const t of [1, -1] as S[]) {
    const l = r.legs[t]
    const load = 1 + t * sway * 0.08
    l.hip.quaternion.copy(mul(Q(0, t * 26), Q(-124 * load, 0, t * 4)))
    l.knee.quaternion.copy(Q(128 * load))
    l.ankle.quaternion.copy(Q(-6))
    const a = r.arms[t]
    a.shoulder.quaternion.copy(mul(Q(-58), Q(0, 0, -t * 4)))
    a.elbow.quaternion.copy(Q(-82))
  }
}

function quadruped(r: Rig, f: number) {
  const tilt = 80
  r.pelvis.position.set(0, 0.53, -0.32 + 0.1 * f)
  r.pelvis.quaternion.copy(Q(tilt))
  r.neck.quaternion.copy(Q(-50))
  for (const t of [1, -1] as S[]) {
    const l = r.legs[t]
    l.hip.quaternion.copy(Q(-tilt - 12 * f))
    l.knee.quaternion.copy(Q(90 + 12 * f))
    l.ankle.quaternion.copy(Q(85))
    const a = r.arms[t]
    a.shoulder.quaternion.copy(Q(-tilt + 2 - 14 * f))
    a.elbow.quaternion.copy(I())
    a.wrist.quaternion.copy(Q(-88 + 16 * f))
  }
}

function standFold(r: Rig, a: number) {
  r.pelvis.position.set(0, 0.98 - 0.06 * (a / 100), -0.1 * (a / 100))
  r.pelvis.quaternion.copy(Q(a * 0.55))
  r.spineLow.quaternion.copy(Q(a * 0.25))
  r.spineHigh.quaternion.copy(Q(a * 0.2))
  r.neck.quaternion.copy(Q(a * 0.15))
  for (const t of [1, -1] as S[]) {
    r.legs[t].hip.quaternion.copy(Q(-a * 0.55))
    r.arms[t].shoulder.quaternion.copy(Q(-a, 0, t * 4))
  }
}

/** Pose une jambe pour que la cheville arrive sur `target` (monde) : genou orienté vers `kneeDir`, pied tenu par `foot`. */
function plant(r: Rig, leg: Leg, target: THREE.Vector3, kneeDir: THREE.Vector3, foot: THREE.Quaternion) {
  const L1 = 0.44, L2 = 0.42
  r.root.updateMatrixWorld(true)
  const hip = leg.hip.getWorldPosition(new THREE.Vector3())
  const d = target.clone().sub(hip)
  const dist = THREE.MathUtils.clamp(d.length(), 0.12, L1 + L2 - 1e-4)
  d.normalize()
  const hipAngle = Math.acos(THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1))
  const kneeIn = Math.acos(THREE.MathUtils.clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1))
  const n = kneeDir.clone().addScaledVector(d, -kneeDir.dot(d)).normalize()
  const thigh = d.clone().multiplyScalar(Math.cos(hipAngle)).addScaledVector(n, Math.sin(hipAngle))
  const y = thigh.clone().negate()
  const z = n.clone().addScaledVector(thigh, -n.dot(thigh)).normalize()
  const x = new THREE.Vector3().crossVectors(y, z)
  const world = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))
  const parent = leg.hip.parent!.getWorldQuaternion(new THREE.Quaternion())
  leg.hip.quaternion.copy(parent.invert().multiply(world))
  leg.knee.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI - kneeIn)
  r.root.updateMatrixWorld(true)
  leg.ankle.quaternion.copy(leg.knee.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(foot))
}

function cossack(r: Rig, s: S, f: number) {
  r.pelvis.position.set(s * 0.3 * f, 0.86 - 0.36 * f, -0.08 * f)
  r.spineLow.quaternion.copy(Q(16 * f))
  // Pieds fixes au sol, écartés ; le bassin descend sur la jambe s, l'autre reste tendue pointe en l'air.
  plant(r, r.legs[s], new THREE.Vector3(s * 0.5, 0.07, 0), new THREE.Vector3(s * 0.5, 0, 1), Q(0, s * 20))
  plant(r, r.legs[other(s)], new THREE.Vector3(-s * 0.55, 0.07, 0), new THREE.Vector3(0, 1 - 0.7 * (1 - f), 0.4), mul(Q(0, -s * 15 * f), Q(-70 * f)))
  for (const t of [1, -1] as S[]) {
    r.arms[t].shoulder.quaternion.copy(mul(Q(-20 - 58 * f), Q(0, 0, t * 6)))
    r.arms[t].elbow.quaternion.copy(Q(-20 - 30 * f))
  }
}

// ---------- Les animations ----------

const list: Clip[] = [
  {
    id: 'cars_cou', period: 8, loops: true,
    focus: { target: [0, 1.45, 0], distance: 3.6 },
    trail: (r) => r.nose,
    pose(r, _s, p) {
      const keys = [Q(36), mul(Q(0, -72), Q(16)), mul(Q(0, -36), Q(-32)), mul(Q(0, 36), Q(-32)), mul(Q(0, 72), Q(16)), Q(36)]
      const q = slerpKeys(keys, p)
      const half = I().slerp(q, 0.5)
      r.neck.quaternion.copy(half)
      r.head.quaternion.copy(half)
    },
  },
  {
    id: 'cars_omoplate', period: 6, loops: true,
    focus: { target: [0, 1.3, 0], distance: 4 },
    trail: (r, s) => r.arms[s].shoulder,
    pose(r, s, p) {
      const a = turn(p)
      const sc = r.arms[s].scapula
      sc.position.set(s * 0.08, 0.2 + 0.05 * Math.cos(a), -0.02 + 0.045 * Math.sin(a))
      sc.quaternion.copy(Q(0, s * 6 * Math.sin(a), s * 3 * Math.cos(a)))
      r.arms[s].shoulder.quaternion.copy(Q(0, 0, s * 4))
      r.arms[s].elbow.quaternion.copy(I())
    },
  },
  {
    id: 'cars_epaule', period: 9, loops: true,
    trail: (r, s) => r.arms[s].tip,
    pose(r, s, p) {
      const a = r.arms[s]
      a.shoulder.quaternion.copy(slerpKeys([I(), mul(Q(-90), Q(0, s * 70)), mul(Q(-175), Q(0, s * 70)), mul(Q(0, s * 20), Q(0, 0, s * 90), Q(0, -s * 70)), I()], p))
      a.elbow.quaternion.identity()
    },
  },
  {
    id: 'cars_coude', period: 8, loops: true,
    focus: { target: [0, 1.15, 0.1], distance: 4.2 },
    trail: (r, s) => r.arms[s].tip,
    pose(r, s, p) {
      const a = r.arms[s]
      a.shoulder.quaternion.copy(Q(-14, 0, s * 8))
      const sup = s * 80
      const flex = lerpKeys([0, 140, 140, 0, 140, 140, 0], p)
      const rot = lerpKeys([sup, sup, -sup, -sup, -sup, sup, sup], p)
      a.elbow.quaternion.copy(mul(Q(-flex), Q(0, rot)))
      const o = r.arms[other(s)]
      o.shoulder.quaternion.copy(mul(Q(-22), Q(0, s * 50), Q(0, 0, -s * 6)))
      o.elbow.quaternion.copy(Q(-100))
    },
  },
  {
    id: 'cars_poignet', period: 6, loops: true,
    focus: { target: [0, 1.1, 0.2], distance: 3.2 },
    trail: (r, s) => r.arms[s].tip,
    pose(r, s, p) {
      const a = r.arms[s]
      a.shoulder.quaternion.copy(Q(-12, 0, s * 6))
      a.elbow.quaternion.copy(mul(Q(-90), Q(0, s * 90)))
      const t = turn(p)
      a.wrist.quaternion.copy(Q(62 * Math.cos(t), 0, s * 28 * Math.sin(t)))
      const o = r.arms[other(s)]
      o.shoulder.quaternion.copy(mul(Q(-20), Q(0, s * 30), Q(0, 0, -s * 4)))
      o.elbow.quaternion.copy(Q(-96))
    },
  },
  {
    id: 'cars_colonne', period: 12, loops: true,
    trail: (r) => r.nose,
    pose(r, _s, p) {
      for (const t of [1, -1] as S[]) {
        r.legs[t].hip.quaternion.copy(Q(0, 0, t * 9))
        r.arms[t].shoulder.quaternion.copy(mul(Q(-40), Q(0, 0, -t * 14), Q(0, -t * 60)))
        r.arms[t].elbow.quaternion.copy(Q(-112))
      }
      r.pelvis.position.y = 0.965
      const keys = [Q(42), mul(Q(0, -30), Q(26, 0, 24)), mul(Q(0, -24), Q(-22, 0, 10)), mul(Q(0, 24), Q(-22, 0, -10)), mul(Q(0, 30), Q(26, 0, -24)), Q(42)]
      const q = slerpKeys(keys, p)
      r.spineLow.quaternion.copy(I().slerp(q, 0.45))
      r.spineHigh.quaternion.copy(I().slerp(q, 0.55))
      r.neck.quaternion.copy(I().slerp(q, 0.2))
    },
  },
  {
    id: 'cars_hanche', period: 10, loops: true,
    trail: (r, s) => r.legs[s].knee,
    pose(r, s, p) {
      const l = r.legs[s]
      l.hip.quaternion.copy(slerpKeys([I(), Q(-98), mul(Q(0, 0, s * 82), Q(0, s * 90)), Q(28), I()], p))
      l.knee.quaternion.copy(Q(lerpKeys([0, 100, 92, 95, 0], p)))
      const o = r.arms[other(s)]
      o.shoulder.quaternion.copy(mul(Q(-10), Q(0, 0, -s * 32)))
      o.elbow.quaternion.copy(Q(-25))
      r.props.pole.visible = true
      r.props.pole.position.set(-s * 0.5, 0.65, 0.12)
    },
  },
  {
    id: 'cars_genou', period: 9, loops: true, low: true,
    focus: { target: [0, 0.4, 0.25], distance: 4.6 },
    trail: (r, s) => r.legs[s].ankle,
    pose(r, s, p) {
      const k = lerpKeys([96, 22, 96, 96, 22, 96, 96], p)
      const rot = lerpKeys([28, 36, 28, -28, -36, -28, 28], p)
      seatedHold(r, s, k, s * rot)
    },
  },
  {
    id: 'cars_cheville', period: 7, loops: true, low: true,
    focus: { target: [0, 0.35, 0.35], distance: 3.6 },
    trail: (r, s) => r.legs[s].toeTip,
    pose(r, s, p) {
      seatedHold(r, s, 78)
      const t = turn(p)
      r.legs[s].ankle.quaternion.copy(Q(-4 - 34 * Math.cos(t), 0, s * 26 * Math.sin(t)))
    },
  },
  {
    id: 'orteils', period: 10, loops: true, low: true,
    focus: { target: [0, 0.16, 0.12], distance: 2.1 },
    pose(r, _s, p) {
      const big = lerpKeys([0, -55, -55, 0, 0, -55, -55, 0, 0], p)
      const small = lerpKeys([0, 0, 0, -50, -50, -50, -50, -20, 0], p)
      for (const t of [1, -1] as S[]) {
        r.legs[t].hip.quaternion.copy(Q(0, 0, t * 3))
        r.legs[t].bigToe.quaternion.copy(Q(big))
        r.legs[t].toes.quaternion.copy(Q(small))
      }
    },
  },
  {
    id: 'transitions_90_90', period: 8, loops: true, repsPerLoop: 2, low: true,
    pose(r, s, p) {
      seated90(r)
      // s devant → milieu → s sur le côté → milieu → s devant.
      // Essuie-glace : les pieds restent posés, chaque jambe tourne autour de l'axe hanche-cheville.
      const turnTo = -s * 80 * Math.cos(turn(p)) * D
      for (const t of [1, -1] as S[]) {
        const l = r.legs[t]
        l.hip.quaternion.copy(mul(Q(0, 0, t * 20), Q(-140)))
        l.knee.quaternion.copy(Q(105))
        l.ankle.quaternion.copy(Q(35))
        r.root.updateMatrixWorld(true)
        const axis = r.pelvis.worldToLocal(l.ankle.getWorldPosition(new THREE.Vector3())).sub(l.hip.position).normalize()
        l.hip.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, turnTo))
      }
      r.spineLow.quaternion.copy(Q(0, lerpKeys([s * 22, 0, -s * 22, 0, s * 22], p), 0))
    },
  },
  {
    id: 'squat_profond_actif', period: 5, loops: true, low: true,
    pose(r, _s, p) {
      deepSquat(r, Math.sin(turn(p)))
    },
  },
  {
    id: 'fente_basse_active', period: 6, loops: true, low: true,
    pose(r, s, p) {
      const f = r.legs[s]
      const b = r.legs[other(s)]
      const push = there(p)
      r.pelvis.position.set(0, 0.57, 0.03 + push * 0.06)
      f.hip.quaternion.copy(Q(-88 + push * 6))
      f.knee.quaternion.copy(Q(90 + push * 6))
      f.ankle.quaternion.copy(Q(-(2 + 12 * push)))
      b.hip.quaternion.copy(Q(12 + push * 9))
      b.knee.quaternion.copy(Q(76 - push * 4))
      b.ankle.quaternion.copy(Q(60))
      handsOnHips(r)
      r.props.cushion.visible = true
      r.props.cushion.position.set(-s * 0.095, 0.025, -0.2)
    },
  },
  {
    id: 'genou_mur_cheville', period: 6, loops: true,
    camera: [1, 0.2, 0.35],
    trail: (r, s) => r.legs[s].knee,
    pose(r, s, p) {
      kneeToWall(r, s, there(p))
    },
  },
  {
    id: 'livre_ouvert_actif', period: 9, loops: true, low: true,
    focus: { target: [0, 0.3, 0.1], distance: 7.2 },
    camera: [0.25, 1.1, 1],
    trail: (r, s) => r.arms[s].tip,
    pose(r, s, p) {
      sideLying(r, s)
      const a = 165 * Math.min(1, there(p) * 1.35)
      r.arms[s].shoulder.quaternion.copy(mul(Q(0, s * a * 0.62), Q(-90)))
      r.spineHigh.quaternion.copy(Q(0, s * a * 0.3))
      r.spineLow.quaternion.copy(Q(0, s * a * 0.08))
      r.neck.quaternion.copy(Q(0, s * a * 0.3))
    },
  },
  {
    id: 'cosaque', period: 7, loops: true,
    pose(r, s, p) {
      cossack(r, s, there(p))
    },
  },

  // ---------- Bilan : on entre doucement dans la position du test et on la tient ----------
  {
    id: 'test:genou_mur', period: 6, loops: true,
    camera: [1, 0.2, 0.35],
    pose(r, s, p) {
      kneeToWall(r, s, 0.75 + 0.25 * there(p))
    },
  },
  {
    id: 'test:squat', period: 5, loops: true, low: true,
    pose(r, _s, p) {
      deepSquat(r, 0.15 * Math.sin(turn(p)))
    },
  },
  {
    id: 'test:hanche_90_90', period: 5, loops: true, low: true,
    pose(r, s, p) {
      seated90(r)
      const o = other(s)
      r.legs[o].hip.quaternion.copy(front90(o))
      r.legs[s].hip.quaternion.copy(mul(side90(s), Q(-8 * there(p))))
      for (const t of [1, -1] as S[]) r.legs[t].knee.quaternion.copy(Q(90))
      r.spineLow.quaternion.copy(Q(0, -s * 22, 0))
      for (const t of [1, -1] as S[]) {
        r.arms[t].shoulder.quaternion.copy(mul(Q(-40), Q(0, 0, -t * 14), Q(0, -t * 60)))
        r.arms[t].elbow.quaternion.copy(Q(-112))
      }
    },
  },
  {
    id: 'test:flexion_avant', period: 7, loops: true,
    pose(r, _s, p) {
      standFold(r, 100 * there(p))
    },
  },
  {
    id: 'test:livre_ouvert', period: 7, loops: true, low: true,
    focus: { target: [0, 0.3, 0.1], distance: 7.2 },
    camera: [0.25, 1.1, 1],
    pose(r, s, p) {
      sideLying(r, s)
      const a = 140 + 25 * there(p)
      r.arms[s].shoulder.quaternion.copy(mul(Q(0, s * a * 0.62), Q(-90)))
      r.spineHigh.quaternion.copy(Q(0, s * a * 0.3))
      r.spineLow.quaternion.copy(Q(0, s * a * 0.08))
      r.neck.quaternion.copy(Q(0, s * a * 0.3))
    },
  },
  {
    id: 'test:mains_dos', period: 6, loops: true,
    camera: [-0.55, 0.2, -1],
    pose(r, s, p) {
      const f = 0.85 + 0.15 * there(p)
      const top = r.arms[s]
      top.shoulder.quaternion.copy(mul(Q(-172 * f), Q(0, 0, s * 4)))
      top.elbow.quaternion.copy(Q(-150 * f))
      const low = r.arms[other(s)]
      low.shoulder.quaternion.copy(mul(Q(24 * f, 0, -s * 6), Q(0, s * 120)))
      low.elbow.quaternion.copy(Q(-140 * f))
    },
  },
  {
    id: 'test:bras_mur', period: 7, loops: true,
    camera: [1, 0.2, 0.3],
    pose(r, _s, p) {
      r.props.wall.visible = true
      r.props.wall.position.set(0, 0.95, -0.2)
      const a = 176 * there(p)
      for (const t of [1, -1] as S[]) {
        r.arms[t].shoulder.quaternion.copy(mul(Q(-a), Q(0, 0, t * 4), Q(0, -t * 90)))
        r.arms[t].elbow.quaternion.identity()
      }
    },
  },
  {
    id: 'test:poignets', period: 6, loops: true, low: true,
    focus: { target: [0, 0.35, -0.08], distance: 6.4 },
    camera: [1, 0.3, 0.5],
    pose(r, _s, p) {
      quadruped(r, there(p))
    },
  },
  {
    id: 'test:equilibre', period: 6, loops: true,
    pose(r, s, p) {
      const w = Math.sin(turn(p))
      const l = r.legs[s]
      l.hip.quaternion.copy(Q(-74 + 3 * w))
      l.knee.quaternion.copy(Q(96))
      r.pelvis.quaternion.copy(Q(0, 0, 1.5 * w))
      r.legs[other(s)].hip.quaternion.copy(Q(0, 0, -1.5 * w))
      handsOnHips(r)
    },
  },
]

export const CLIPS: Record<string, Clip> = Object.fromEntries(list.map((c) => [c.id, c]))
