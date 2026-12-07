import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { MOB_EXERCISES, MOB_TESTS } from '../src/library/mobility'
import { CLIPS, poseClip } from '../src/three/clips'
import { createRig, type Rig, type S } from '../src/three/rig'
import { getStage } from '../src/three/stage'

const rig = createRig({ figure: '#F2EFF9', joint: '#9893C4' })

const ends = (r: Rig) => {
  r.root.updateMatrixWorld(true)
  const v = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3())
  return [r.arms[1].tip, r.arms[-1].tip, r.legs[1].toeTip, r.legs[-1].toeTip, r.head].map(v)
}

describe('animations du bonhomme', () => {
  it('une animation pour chaque exercice et chaque test du bilan', () => {
    for (const id of Object.keys(MOB_EXERCISES)) expect(CLIPS[id], id).toBeDefined()
    for (const t of MOB_TESTS) expect(CLIPS[`test:${t.id}`], t.id).toBeDefined()
  })

  it('chaque position est valide (rotations finies et normées), des deux côtés', () => {
    for (const [id, clip] of Object.entries(CLIPS)) {
      for (const s of [1, -1] as S[]) {
        for (const p of [0, 0.25, 0.5, 0.75, 1]) {
          poseClip(rig, clip, s, p)
          rig.root.traverse((o) => {
            const q = o.quaternion
            expect(Number.isFinite(q.x + q.y + q.z + q.w), `${id} ${s} ${p}`).toBe(true)
            expect(Math.abs(q.length() - 1), `${id} ${s} ${p}`).toBeLessThan(1e-4)
          })
        }
      }
    }
  })

  it('les animations en boucle reviennent à leur départ (mains, pieds, tête à 1 cm près)', () => {
    for (const [id, clip] of Object.entries(CLIPS)) {
      if (!clip.loops) continue
      for (const s of [1, -1] as S[]) {
        poseClip(rig, clip, s, 0)
        const a = ends(rig)
        poseClip(rig, clip, s, 1)
        const b = ends(rig)
        a.forEach((v, i) => expect(v.distanceTo(b[i]), `${id} ${s} point ${i}`).toBeLessThan(0.01))
      }
    }
  })

  it('le bonhomme ne passe pas sous le sol', () => {
    for (const [id, clip] of Object.entries(CLIPS)) {
      for (const p of [0, 0.2, 0.4, 0.6, 0.8]) {
        poseClip(rig, clip, 1, p)
        for (const v of ends(rig)) expect(v.y, `${id} ${p}`).toBeGreaterThan(-0.03)
      }
    }
  })
})

describe('scène 3D', () => {
  it('sans WebGL, pas de scène (l’écran montre le texte seul)', () => {
    expect(getStage()).toBeNull()
  })
})
