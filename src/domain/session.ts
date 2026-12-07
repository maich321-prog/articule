// Moteur de séance : ce que l'écran affiche pour l'exercice en cours (tours, sens, côté, minuteur).
// Logique pure : pas d'écran, pas de 3D.
import type { RoutineItem } from './mobilityPlan'

export type Side = 'droite' | 'gauche' | null
export interface RepsPlan { kind: 'reps'; reps: number; perDir: boolean; sides: Side[]; sets: number; repSec: number }
export interface TimePlan { kind: 'time'; sec: number; sides: Side[]; sets: number }

export function planFor(item: RoutineItem): RepsPlan | TimePlan {
  const d = item.dose
  const sides: Side[] = d.perSide ? ['droite', 'gauche'] : [null]
  if (d.sec !== undefined) return { kind: 'time', sec: d.sec, sides, sets: d.sets }
  return { kind: 'reps', reps: d.reps ?? 1, perDir: !!d.perDir, sides, sets: d.sets, repSec: d.repSec ?? 6 }
}

export interface RepsPos {
  set: number
  side: Side
  dir: 1 | 2 | null
  rep: number
  /** 0..1 dans la répétition en cours. */
  progress: number
}

/** Ordre : pour chaque série, pour chaque côté, sens 1 (toutes les répétitions) puis sens 2. */
export function repsPosition(p: RepsPlan, elapsedSec: number): RepsPos & { done: boolean } {
  const dirs = p.perDir ? 2 : 1
  const perSide = p.reps * dirs
  const total = perSide * p.sides.length * p.sets
  const k = Math.floor(Math.max(0, elapsedSec) / p.repSec)
  const done = k >= total
  const i = Math.min(k, total - 1)
  const progress = done ? 1 : (elapsedSec % p.repSec) / p.repSec
  const inSide = i % perSide
  const sideIdx = Math.floor(i / perSide) % p.sides.length
  return {
    set: Math.floor(i / (perSide * p.sides.length)) + 1,
    side: p.sides[sideIdx],
    dir: p.perDir ? ((Math.floor(inSide / p.reps) + 1) as 1 | 2) : null,
    rep: (inSide % p.reps) + 1,
    progress,
    done,
  }
}

export function counterText(pos: RepsPos, plan: RepsPlan): { big: string; small: string } {
  const parts: string[] = []
  if (pos.dir) parts.push(`sens ${pos.dir}`)
  if (pos.side) parts.push(pos.side === 'droite' ? 'côté droit' : 'côté gauche')
  if (plan.sets > 1) parts.push(`série ${pos.set}/${plan.sets}`)
  return { big: `${pos.rep}/${plan.reps}`, small: parts.length ? parts.join(' · ') : 'répétitions' }
}

export interface TimerState {
  phase: 'ready' | 'countdown' | 'running' | 'paused' | 'finished'
  /** Index dans séries × côtés. */
  segment: number
  /** Secondes restantes (compte à rebours ou segment). */
  left: number
}
export type TimerEvent = 'go' | 'switch' | 'end'

export const COUNTDOWN_SEC = 3
/** Au retour d'un écran verrouillé, le minuteur n'avance pas de plus d'une seconde d'un coup. */
const MAX_DT = 1

export const startTimer = (_p: TimePlan): TimerState => ({ phase: 'countdown', segment: 0, left: COUNTDOWN_SEC })

export const segmentSide = (p: TimePlan, segment: number): Side => p.sides[segment % p.sides.length]

export function tickTimer(p: TimePlan, s: TimerState, dt: number): { state: TimerState; events: TimerEvent[] } {
  if (s.phase !== 'countdown' && s.phase !== 'running') return { state: s, events: [] }
  const left = s.left - Math.min(Math.max(dt, 0), MAX_DT)
  if (left > 1e-9) return { state: { ...s, left }, events: [] }
  if (s.phase === 'countdown') return { state: { phase: 'running', segment: s.segment, left: p.sec }, events: ['go'] }
  const segments = p.sides.length * p.sets
  if (s.segment + 1 < segments) return { state: { phase: 'running', segment: s.segment + 1, left: p.sec }, events: ['switch'] }
  return { state: { phase: 'finished', segment: s.segment, left: 0 }, events: ['end'] }
}
