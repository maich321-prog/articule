// Mobilité du matin (v2) : routine du jour, régularité, niveau et bilans.
// Logique pure, sans interface. Les exercices sont dans library/mobility.ts.
import { addDays, daysBetween, weekdayOf } from './dates'
import type { ISODate, MobilityTest, MobLevel, MobVersion, Profile, SessionLog } from './types'
import { BIG_JOINTS, MOB_EXERCISES, MOB_ROUTINES, MOB_TESTS, type MobDose, type MobExercise, type MobZone } from '../library/mobility'

export const MOB_CODE: Record<MobVersion, string> = { express: 'MOBX', quotidienne: 'MOBQ', approfondie: 'MOBA' }
export const VERSION_LABEL: Record<MobVersion, string> = { express: 'Express', quotidienne: 'Quotidienne', approfondie: 'Approfondie' }
export const LEVEL_LABEL: Record<MobLevel, string> = { 1: 'Contrôle', 2: 'Amplitude', 3: 'Force en fin d’amplitude' }

export function versionOfCode(code: string | undefined): MobVersion | null {
  const v = (Object.keys(MOB_CODE) as MobVersion[]).find((k) => MOB_CODE[k] === code)
  return v ?? null
}

export const isMobilityLog = (l: SessionLog): boolean => !!l.templateCode?.startsWith('MOB')

/** Une routine compte (série, grille, critères) dès la moitié des exercices faits. */
export const counts = (l: SessionLog): boolean => !!l.mob && l.mob.done.length * 2 >= l.mob.total

/** Les routines qui comptent, de la plus ancienne à la plus récente. */
/** Toutes les routines, même arrêtées tôt : une douleur notée compte toujours. */
const allMobLogs = (logs: SessionLog[]) => logs.filter(isMobilityLog)

export const mobLogs = (logs: SessionLog[]) =>
  logs.filter((l) => isMobilityLog(l) && counts(l)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

/**
 * Version conseillée ce matin, sans rien demander : express si douleur ou raideur récente,
 * approfondie le jour choisi, quotidienne sinon.
 */
export function suggestVersion(today: ISODate, profile: Profile, logs: SessionLog[]): { version: MobVersion; why: string } {
  if (easeReason(today, logs)) return { version: 'express', why: 'Douleur ou raideur ces derniers jours : version express, en douceur.' }
  if (weekdayOf(today) === profile.deepDay) return { version: 'approfondie', why: 'Jour de la version approfondie.' }
  return { version: 'quotidienne', why: 'Ta routine principale.' }
}

export interface Regularity {
  /** Matins d'affilée avec une routine (aujourd'hui compte s'il est fait, sinon on part d'hier). */
  streak: number
  last7: number
  last28: number
  /** 28 derniers jours, du plus ancien à aujourd'hui : true = routine faite. */
  grid: { date: ISODate; done: boolean }[]
}

export function regularity(today: ISODate, logs: SessionLog[]): Regularity {
  const days = new Set(mobLogs(logs).map((l) => l.date))
  let d = days.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (days.has(d)) {
    streak++
    d = addDays(d, -1)
  }
  const grid = Array.from({ length: 28 }, (_, i) => {
    const date = addDays(today, i - 27)
    return { date, done: days.has(date) }
  })
  const last7 = grid.slice(-7).filter((x) => x.done).length
  const last28 = grid.filter((x) => x.done).length
  return { streak, last7, last28, grid }
}

/** Record : la plus longue suite de matins avec une routine qui compte. */
export function bestStreak(logs: SessionLog[]): number {
  const days = [...new Set(mobLogs(logs).map((l) => l.date))].sort()
  let best = 0
  let run = 0
  days.forEach((d, i) => {
    run = i > 0 && daysBetween(days[i - 1], d) === 1 ? run + 1 : 1
    best = Math.max(best, run)
  })
  return best
}

const maxPain = (l: SessionLog) => l.pains.reduce((m, p) => Math.max(m, p.score), 0)

export interface LevelAdvice {
  level: MobLevel
  /** Critères pour passer au niveau suivant (null au niveau 3). */
  criteria: { label: string; ok: boolean }[] | null
  canLevelUp: boolean
  /** Lever le pied quelques jours (douleur, routines vécues comme dures). */
  ease: string | null
  /** Jours depuis le dernier bilan (null = jamais fait). */
  sinceTest: number | null
  testDue: boolean
}

export const LEVEL_MIN_DAYS = 14
export const TEST_EVERY_DAYS = 28

export function levelAdvice(today: ISODate, profile: Profile, logs: SessionLog[], tests: MobilityTest[]): LevelAdvice {
  const level: MobLevel = profile.mobLevel ?? 1
  const ml = mobLogs(logs)
  const recent14 = ml.filter((l) => daysBetween(l.date, today) < 14 && l.date <= today)
  const rated = ml.filter((l) => l.mob?.control !== undefined).slice(-5)
  const avgControl = rated.length ? rated.reduce((s, l) => s + (l.mob!.control ?? 0), 0) / rated.length : 0
  const painWeek = allMobLogs(logs).some((l) => l.date <= today && daysBetween(l.date, today) < 7 && maxPain(l) >= 3)
  const since = profile.mobLevelSince ?? profile.startDate ?? today
  const daysAtLevel = Math.max(0, daysBetween(since, today))
  const last = [...tests].sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  const sinceTest = last ? daysBetween(last.date, today) : null

  const criteria =
    level === 3
      ? null
      : [
          { label: `${LEVEL_MIN_DAYS} jours au niveau actuel (${Math.min(daysAtLevel, LEVEL_MIN_DAYS)}/${LEVEL_MIN_DAYS})`, ok: daysAtLevel >= LEVEL_MIN_DAYS },
          { label: `10 routines sur les 14 derniers jours (${recent14.length}/10)`, ok: recent14.length >= 10 },
          { label: `Contrôle noté 4/5 ou plus sur tes 5 dernières routines${rated.length ? ` (moyenne ${avgControl.toFixed(1)})` : ''}`, ok: rated.length >= 5 && avgControl >= 4 },
          { label: 'Aucune douleur (3/10 ou plus) cette semaine', ok: !painWeek },
          { label: 'Un bilan de mobilité fait il y a moins de 4 semaines', ok: sinceTest !== null && sinceTest <= TEST_EVERY_DAYS },
        ]

  const ease = easeReason(today, logs)

  return {
    level,
    criteria,
    canLevelUp: !!criteria && criteria.every((c) => c.ok) && !ease,
    ease,
    sinceTest,
    testDue: sinceTest === null || sinceTest >= TEST_EVERY_DAYS,
  }
}

/** Lever le pied quelques jours : douleur (3/10 ou plus) ces 3 derniers jours, ou 3 routines raides de suite. */
export function easeReason(today: ISODate, logs: SessionLog[]): string | null {
  const ml = mobLogs(logs).filter((l) => l.date <= today)
  const last3 = ml.slice(-3)
  const hardRecent = last3.length === 3 && last3.every((l) => l.mob?.ease !== undefined && l.mob.ease <= 2)
  const painRecent = allMobLogs(logs).some((l) => l.date <= today && daysBetween(l.date, today) < 3 && maxPain(l) >= 3)
  return painRecent
    ? 'Douleur notée ces derniers jours : prends les variantes faciles, reste loin de la zone qui fait mal, et si ça ne passe pas en quelques jours, montre-la au médecin ou au kiné.'
    : hardRecent
      ? 'Tes 3 dernières routines étaient raides : cette semaine, variantes faciles et amplitude plus petite.'
      : null
}

/** Zones à travailler en priorité d'après le dernier bilan (résultats sous le seuil ou écart gauche/droite). */
export function priorityZones(tests: MobilityTest[]): { zone: MobZone; why: string }[] {
  const last = [...tests].sort((a, b) => (a.date < b.date ? 1 : -1))[0]
  if (!last) return []
  const out: { zone: MobZone; why: string }[] = []
  for (const t of MOB_TESTS) {
    const r = last.results[t.id]
    if (!r) continue
    const verdict = judgeTest(t.id, r)
    if (verdict.weak || verdict.asym) out.push({ zone: t.zone, why: `${t.name} : ${verdict.text}` })
  }
  // Une zone n'apparaît qu'une fois.
  return out.filter((x, i) => out.findIndex((y) => y.zone === x.zone) === i)
}

export interface TestVerdict {
  weak: boolean
  asym: boolean
  text: string
}

/** 2.5 → « 2,5 » (arrondi au dixième). */
export const frNum = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

export function judgeTest(id: string, r: { g?: number; d?: number; v?: number }): TestVerdict {
  const t = MOB_TESTS.find((x) => x.id === id)
  if (!t) return { weak: false, asym: false, text: '' }
  const vals = t.sides ? [r.g, r.d].filter((x): x is number => x !== undefined) : r.v !== undefined ? [r.v] : []
  if (!vals.length) return { weak: false, asym: false, text: 'pas de résultat' }
  const worst = t.higherIsBetter ? Math.min(...vals) : Math.max(...vals)
  const weak = t.higherIsBetter ? worst < t.target : worst > t.target
  const asym = t.sides && r.g !== undefined && r.d !== undefined && Math.abs(r.g - r.d) >= t.asymmetry
  const parts: string[] = []
  if (weak) parts.push(`sous l’objectif (${t.targetText})`)
  if (asym) parts.push(`écart gauche/droite de ${frNum(Math.abs(r.g! - r.d!))} ${t.unit}`)
  return { weak, asym: !!asym, text: parts.length ? parts.join(', ') : 'bon' }
}

export interface RoutineItem {
  exercise: MobExercise
  dose: MobDose
  /** Variante conseillée aujourd'hui. */
  variant: 'facile' | 'normale' | 'difficile'
  priority: boolean
}

export interface Routine {
  version: MobVersion
  level: MobLevel
  items: RoutineItem[]
  minutes: number
}

/**
 * Routine du jour : même ordre dans les 3 versions (du cou aux chevilles).
 * Niveau → dose ; douleur ou raideur récente → variantes faciles ; zone prioritaire → une série de plus
 * (sauf en express, qui reste courte).
 */
export function buildRoutine(version: MobVersion, level: MobLevel, opts: { ease?: boolean; priorities?: MobZone[] } = {}): Routine {
  const prio = new Set(opts.priorities ?? [])
  const items: RoutineItem[] = MOB_ROUTINES[version]
    .filter((id) => {
      const ex = MOB_EXERCISES[id]
      return ex && (ex.minLevel ?? 1) <= level
    })
    .map((id) => {
      const exercise = MOB_EXERCISES[id]
      // Express : toujours la dose minimale de la formation (niveau 1, une série) pour rester courte.
      // Approfondie : un 2e tour des grosses articulations.
      let dose: MobDose = version === 'express' ? { ...exercise.dose[1], sets: 1 } : exercise.dose[level]
      if (version === 'approfondie' && BIG_JOINTS.includes(exercise.id)) dose = { ...dose, sets: dose.sets + 1 }
      const priority = prio.has(exercise.zone)
      if (priority && version !== 'express') dose = { ...dose, sets: dose.sets + 1 }
      const variant = opts.ease ? 'facile' : level === 3 && exercise.source === 'complement' ? 'difficile' : 'normale'
      return { exercise, dose, variant, priority }
    })
  const seconds = items.reduce((s, it) => s + doseSeconds(it.dose), 0)
  return { version, level, items, minutes: Math.max(1, Math.round(seconds / 60)) }
}

/** Durée estimée d'une dose : ~6 s par répétition lente, tenue en secondes, ×2 si par côté, + 10 s de transition. */
export function doseSeconds(d: MobDose): number {
  const one = d.sec ?? (d.reps ?? 0) * (d.perDir ? 2 : 1) * (d.repSec ?? 6)
  return one * (d.perSide ? 2 : 1) * d.sets + 10
}

export function doseText(d: MobDose): string {
  const sets = d.sets > 1 ? `${d.sets} × ` : ''
  const what = d.sec ? `${d.sec} s` : `${d.reps} ${d.perDir ? 'par sens' : 'rép.'}`
  const side = d.perSide ? ' / côté' : ''
  return `${sets}${what}${side}`
}
