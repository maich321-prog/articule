import { describe, expect, it } from 'vitest'
import { buildRoutine } from '../src/domain/mobilityPlan'
import { counterText, planFor, repsPosition, startTimer, tickTimer, type TimePlan, type TimerState } from '../src/domain/session'

const item = (id: string, version: 'quotidienne' | 'approfondie' = 'approfondie') => buildRoutine(version, 1).items.find((i) => i.exercise.id === id)!

describe('minuteur', () => {
  const fente = planFor(item('fente_basse_active')) as TimePlan

  it('fente basse : 30 s par côté, droite puis gauche', () => {
    expect(fente).toEqual({ kind: 'time', sec: 30, sides: ['droite', 'gauche'], sets: 1 })
  })

  it('compte à rebours de 3 s, puis 30 s, change de côté, puis fin', () => {
    let s: TimerState = startTimer(fente)
    expect(s).toEqual({ phase: 'countdown', segment: 0, left: 3 })
    const step = (dt: number) => {
      const r = tickTimer(fente, s, dt)
      s = r.state
      return r.events
    }
    expect(step(1)).toEqual([])
    expect(step(1)).toEqual([])
    expect(step(1)).toEqual(['go'])
    expect(s).toMatchObject({ phase: 'running', segment: 0, left: 30 })
    for (let i = 0; i < 29; i++) step(1)
    expect(step(1)).toEqual(['switch'])
    expect(s).toMatchObject({ phase: 'running', segment: 1, left: 30 })
    for (let i = 0; i < 29; i++) step(1)
    expect(step(1)).toEqual(['end'])
    expect(s).toMatchObject({ phase: 'finished', left: 0 })
  })

  it('retour après l’écran verrouillé : au plus 1 s d’un coup', () => {
    const running: TimerState = { phase: 'running', segment: 0, left: 30 }
    expect(tickTimer(fente, running, 600).state.left).toBe(29)
  })

  it('en pause, le temps ne bouge pas', () => {
    const paused: TimerState = { phase: 'paused', segment: 0, left: 12 }
    expect(tickTimer(fente, paused, 1)).toEqual({ state: paused, events: [] })
  })

  it('squat profond : une seule série, sans côté', () => {
    expect(planFor(item('squat_profond_actif', 'quotidienne'))).toEqual({ kind: 'time', sec: 45, sides: [null], sets: 1 })
  })
})

describe('tours de rotation', () => {
  const epaule = planFor(item('cars_epaule', 'quotidienne'))
  if (epaule.kind !== 'reps') throw new Error('épaule = tours')

  it('épaule : 3 par sens, de chaque côté', () => {
    expect(epaule).toEqual({ kind: 'reps', reps: 3, perDir: true, sides: ['droite', 'gauche'], sets: 1, repSec: 6 })
  })

  it('position : tour, sens, côté', () => {
    expect(repsPosition(epaule, 0)).toMatchObject({ set: 1, side: 'droite', dir: 1, rep: 1, done: false })
    expect(repsPosition(epaule, 3).progress).toBeCloseTo(0.5)
    expect(repsPosition(epaule, 20)).toMatchObject({ side: 'droite', dir: 2, rep: 1 })
    expect(repsPosition(epaule, 37)).toMatchObject({ side: 'gauche', dir: 1, rep: 1 })
    expect(repsPosition(epaule, 72)).toMatchObject({ done: true })
  })

  it('texte du compteur', () => {
    expect(counterText(repsPosition(epaule, 0), epaule)).toEqual({ big: '1/3', small: 'sens 1 · côté droit' })
    expect(counterText(repsPosition(epaule, 40), epaule)).toEqual({ big: '1/3', small: 'sens 1 · côté gauche' })
  })

  it('cou : un seul côté, pas de mention de côté', () => {
    const cou = planFor(item('cars_cou', 'quotidienne'))
    if (cou.kind !== 'reps') throw new Error('cou = tours')
    expect(cou.sides).toEqual([null])
    expect(counterText(repsPosition(cou, 0), cou)).toEqual({ big: '1/3', small: 'sens 1' })
  })

  it('exercice sans sens (90/90) : juste le compte', () => {
    const p = planFor(item('transitions_90_90', 'quotidienne'))
    if (p.kind !== 'reps') throw new Error('90/90 = répétitions')
    expect(counterText(repsPosition(p, 0), p)).toEqual({ big: '1/6', small: 'répétitions' })
  })
})
