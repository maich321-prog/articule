import { describe, expect, it } from 'vitest'
import { addDays } from '../src/domain/dates'
import {
  bestStreak, buildRoutine, counts, doseSeconds, doseText, judgeTest, levelAdvice, priorityZones, regularity, suggestVersion, versionOfCode,
} from '../src/domain/mobilityPlan'
import { DEFAULT_PROFILE, type MobilityTest, type Profile, type SessionLog } from '../src/domain/types'
import { MOB_EXERCISES, MOB_ROUTINES, MOB_TESTS } from '../src/library/mobility'

const TODAY = '2026-12-20' // un dimanche
const TUESDAY = '2026-12-15'
const profile: Profile = { ...DEFAULT_PROFILE, startDate: '2026-12-01' }
const full = Array.from({ length: 11 }, (_, i) => `e${i}`)
const mob = (date: string, o: Partial<SessionLog['mob']> = {}, pains: SessionLog['pains'] = []): SessionLog => ({
  id: `m-${date}`, date, origin: 'solo', templateCode: 'MOBQ', durationMin: 12, rpe: 2, pains,
  mob: { version: 'quotidienne', level: 1, done: full, total: 11, ease: 4, control: 4, ...o },
})
const days = (n: number, o: Partial<SessionLog['mob']> = {}) => Array.from({ length: n }, (_, i) => mob(addDays(TODAY, -i), o))

describe('suggestVersion', () => {
  it('approfondie le jour choisi (dimanche par défaut), quotidienne sinon', () => {
    expect(suggestVersion(TODAY, profile, []).version).toBe('approfondie')
    expect(suggestVersion(TUESDAY, profile, []).version).toBe('quotidienne')
    expect(suggestVersion(TUESDAY, { ...profile, deepDay: 2 }, []).version).toBe('approfondie')
  })
  it('express après une douleur ou 3 routines raides, même le jour de l’approfondie', () => {
    const pain = [mob(addDays(TODAY, -1), {}, [{ zone: 'genou', score: 4 }])]
    const v = suggestVersion(TODAY, profile, pain)
    expect(v.version).toBe('express')
    expect(v.why).toMatch(/Douleur ou raideur/)
    expect(suggestVersion(TUESDAY, profile, days(3, { ease: 2 }).map((l, i) => ({ ...l, date: addDays(TUESDAY, -i - 1) }))).version).toBe('express')
  })
})

describe('routines partielles', () => {
  it('une routine compte dès la moitié des exercices faits', () => {
    expect(counts(mob(TODAY, { done: full.slice(0, 6), total: 12 }))).toBe(true)
    expect(counts(mob(TODAY, { done: full.slice(0, 5), total: 12 }))).toBe(false)
  })
  it('une routine sous la moitié ne compte pas dans la série', () => {
    const logs = [mob(TODAY, { done: full.slice(0, 3), total: 12 }), mob(addDays(TODAY, -1))]
    expect(regularity(TODAY, logs).streak).toBe(1)
    expect(regularity(TODAY, logs).grid[27].done).toBe(false)
  })
})

describe('douleur sur une routine arrêtée', () => {
  it('compte quand même : version douce le lendemain, pas de montée de niveau cette semaine', () => {
    const stopped = mob(addDays(TUESDAY, -1), { done: full.slice(0, 3) }, [{ zone: 'epaule', score: 6 }])
    expect(counts(stopped)).toBe(false)
    expect(suggestVersion(TUESDAY, profile, [stopped]).version).toBe('express')
    const adv = levelAdvice(TUESDAY, profile, [stopped], [])
    expect(adv.ease).toMatch(/Douleur/)
    expect(adv.criteria!.find((c) => c.label.startsWith('Aucune douleur'))!.ok).toBe(false)
  })
})

describe('regularity', () => {
  it('compte les matins d’affilée (aujourd’hui pas encore fait = on part d’hier) et les 7/28 jours', () => {
    const logs = [mob(addDays(TODAY, -1)), mob(addDays(TODAY, -2)), mob(addDays(TODAY, -4))]
    const r = regularity(TODAY, logs)
    expect(r.streak).toBe(2)
    expect(r.last7).toBe(3)
    expect(r.grid).toHaveLength(28)
    expect(r.grid[27]).toEqual({ date: TODAY, done: false })
    expect(regularity(TODAY, [...logs, mob(TODAY)]).streak).toBe(3)
  })
  it('record : la plus longue suite de matins', () => {
    const d = (n: number) => mob(`2026-12-0${n}`)
    expect(bestStreak([d(1), d(2), d(3), d(5), d(6)])).toBe(3)
    expect(bestStreak([])).toBe(0)
  })
})

describe('buildRoutine', () => {
  it('trois versions cohérentes : express ⊂ quotidienne ⊂ approfondie, dans le même ordre', () => {
    const x = MOB_ROUTINES.express
    const q = MOB_ROUTINES.quotidienne
    const a = MOB_ROUTINES.approfondie
    expect(x.every((id) => q.includes(id))).toBe(true)
    expect(q.every((id) => a.includes(id))).toBe(true)
    const order = (list: string[]) => list.filter((id) => x.includes(id))
    expect(order(q)).toEqual(x)
    expect(order(a)).toEqual(x)
    for (const id of a) expect(MOB_EXERCISES[id]).toBeDefined()
  })
  it('durées : express ~5 min, quotidienne 10-15 min, approfondie 20-30 min (niveau 1)', () => {
    const m = (v: 'express' | 'quotidienne' | 'approfondie', lvl: 1 | 2 | 3 = 1) => buildRoutine(v, lvl).minutes
    expect(m('express')).toBeGreaterThanOrEqual(4)
    expect(m('express')).toBeLessThanOrEqual(7)
    expect(m('quotidienne')).toBeGreaterThanOrEqual(10)
    expect(m('quotidienne')).toBeLessThanOrEqual(16)
    expect(m('approfondie')).toBeGreaterThanOrEqual(20)
    expect(m('approfondie')).toBeLessThanOrEqual(32)
    expect(m('express', 3)).toBeLessThanOrEqual(8)
  })
  it('express garde la dose minimale de la formation : 3 rotations par sens, une série', () => {
    for (const it of buildRoutine('express', 3).items) {
      expect(it.dose.sets).toBe(1)
      if (it.dose.reps !== undefined) expect(it.dose.reps).toBeLessThanOrEqual(3)
    }
  })
  it('le cosaque n’arrive qu’au niveau 2', () => {
    expect(buildRoutine('approfondie', 1).items.some((i) => i.exercise.id === 'cosaque')).toBe(false)
    expect(buildRoutine('approfondie', 2).items.some((i) => i.exercise.id === 'cosaque')).toBe(true)
  })
  it('zone prioritaire : une série de plus (pas en express) ; douleur récente : variantes faciles', () => {
    const base = buildRoutine('quotidienne', 1).items.find((i) => i.exercise.id === 'cars_cheville')!
    const prio = buildRoutine('quotidienne', 1, { priorities: ['chevilles'] }).items.find((i) => i.exercise.id === 'cars_cheville')!
    expect(prio.dose.sets).toBe(base.dose.sets + 1)
    expect(prio.priority).toBe(true)
    expect(buildRoutine('express', 1, { priorities: ['chevilles'] }).items.find((i) => i.exercise.id === 'cars_cheville')!.dose.sets).toBe(1)
    expect(buildRoutine('quotidienne', 1, { ease: true }).items.every((i) => i.variant === 'facile')).toBe(true)
  })
  it('chaque exercice a une fiche complète et une dose pour les 3 niveaux', () => {
    for (const ex of Object.values(MOB_EXERCISES)) {
      expect(ex.steps.length).toBeGreaterThan(1)
      expect(ex.mistakes.length).toBeGreaterThan(0)
      for (const f of [ex.goal, ex.targets, ex.start, ex.breath, ex.tempo, ex.feel, ex.easier, ex.harder, ex.stop]) expect(f.length).toBeGreaterThan(5)
      expect(ex.dose[1] && ex.dose[2] && ex.dose[3]).toBeTruthy()
      if (ex.source === 'formation') expect(ex.timecode).toMatch(/^\d{1,2}:\d{2}$/)
      else expect(ex.why).toBeTruthy()
    }
  })
})

describe('dose', () => {
  it('texte et durée', () => {
    expect(doseText({ reps: 3, perDir: true, perSide: true, sets: 1 })).toBe('3 par sens / côté')
    expect(doseText({ sec: 30, perSide: true, sets: 2 })).toBe('2 × 30 s / côté')
    expect(doseSeconds({ reps: 3, perDir: true, perSide: true, sets: 1, repSec: 8 })).toBe(3 * 2 * 8 * 2 + 10)
  })
  it('versionOfCode', () => {
    expect(versionOfCode('MOBX')).toBe('express')
    expect(versionOfCode('MOB3')).toBeNull()
  })
})

describe('levelAdvice', () => {
  const test0: MobilityTest = { id: 't', date: addDays(TODAY, -10), results: {} }
  it('niveau 1 par défaut, critères pas remplis au début', () => {
    const a = levelAdvice(TODAY, { ...profile, startDate: TODAY }, [], [])
    expect(a.level).toBe(1)
    expect(a.canLevelUp).toBe(false)
    expect(a.testDue).toBe(true)
    expect(a.sinceTest).toBeNull()
  })
  it('peut monter : 14 jours au niveau, 10 routines sur 14 jours, contrôle ≥ 4, pas de douleur, bilan récent', () => {
    const p = { ...profile, mobLevel: 1 as const, mobLevelSince: addDays(TODAY, -20) }
    expect(levelAdvice(TODAY, p, days(12, { control: 4 }), [test0]).canLevelUp).toBe(true)
    expect(levelAdvice(TODAY, p, days(8, { control: 5 }), [test0]).canLevelUp).toBe(false)
    expect(levelAdvice(TODAY, p, days(12, { control: 3 }), [test0]).canLevelUp).toBe(false)
    expect(levelAdvice(TODAY, p, days(12, { control: 5 }), []).canLevelUp).toBe(false)
    expect(levelAdvice(TODAY, { ...p, mobLevelSince: addDays(TODAY, -5) }, days(12, { control: 5 }), [test0]).canLevelUp).toBe(false)
  })
  it('une douleur récente bloque la montée et conseille de lever le pied', () => {
    const p = { ...profile, mobLevelSince: addDays(TODAY, -20) }
    const logs = [...days(12, { control: 5 }).slice(1), mob(TODAY, { control: 5 }, [{ zone: 'autre', score: 4, note: 'genou' }])]
    const a = levelAdvice(TODAY, p, logs, [test0])
    expect(a.canLevelUp).toBe(false)
    expect(a.ease).toMatch(/Douleur/)
  })
  it('3 routines raides de suite : variantes faciles', () => {
    expect(levelAdvice(TODAY, profile, days(3, { ease: 2 }), []).ease).toMatch(/raides/)
  })
  it('niveau 3 : plus de critères', () => {
    expect(levelAdvice(TODAY, { ...profile, mobLevel: 3 }, [], []).criteria).toBeNull()
  })
  it('bilan à refaire après 28 jours', () => {
    expect(levelAdvice(TODAY, profile, [], [{ ...test0, date: addDays(TODAY, -28) }]).testDue).toBe(true)
    expect(levelAdvice(TODAY, profile, [], [{ ...test0, date: addDays(TODAY, -27) }]).testDue).toBe(false)
  })
})

describe('bilan de mobilité', () => {
  it('juge un résultat : sous l’objectif et asymétrie', () => {
    expect(judgeTest('genou_mur', { g: 12, d: 11 })).toMatchObject({ weak: false, asym: false })
    expect(judgeTest('genou_mur', { g: 8, d: 12 })).toMatchObject({ weak: true, asym: true })
    expect(judgeTest('mains_dos', { g: 10, d: 25 })).toMatchObject({ weak: true, asym: true })
    expect(judgeTest('flexion_avant', { v: -3 })).toMatchObject({ weak: false })
    expect(judgeTest('squat', { v: 1 })).toMatchObject({ weak: true })
  })
  it('zones prioritaires d’après le dernier bilan, une fois chacune', () => {
    const tests: MobilityTest[] = [
      { id: 'a', date: '2026-11-01', results: { equilibre: { g: 5, d: 5 } } },
      { id: 'b', date: '2026-12-01', results: { genou_mur: { g: 7, d: 12 }, squat: { v: 1 }, equilibre: { g: 25, d: 26 } } },
    ]
    expect(priorityZones(tests).map((z) => z.zone)).toEqual(['chevilles'])
    expect(priorityZones([])).toEqual([])
  })
  it('chaque test a son mode d’emploi et sa lecture', () => {
    for (const t of MOB_TESTS) {
      expect(t.how.length).toBeGreaterThan(1)
      expect(t.read.length).toBeGreaterThan(10)
    }
  })
})

describe('chiffres à la française', () => {
  it('un écart à virgule s’écrit avec une virgule', () => {
    expect(judgeTest('genou_mur', { g: 11, d: 8.5 }).text).toContain('écart gauche/droite de 2,5 cm')
  })
})
