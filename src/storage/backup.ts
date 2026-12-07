// Sauvegarde d'Articule (fichier JSON) et reprise de la mobilité d'une sauvegarde d'App boxe.
import { isMobilityLog } from '../domain/mobilityPlan'
import { DEFAULT_PROFILE, type MobilityTest, type Profile, type SessionLog } from '../domain/types'

export interface AllData {
  profile: Profile
  logs: SessionLog[]
  tests: MobilityTest[]
}

export type Source = 'articule' | 'app-boxe'
export type ImportResult = { ok: true; logs: number; tests: number } | { ok: false; error: string }

export function serializeBackup(data: AllData, now: Date = new Date()): string {
  return JSON.stringify({ app: 'articule', version: 1, exportedAt: now.toISOString(), ...data }, null, 2)
}

type Rec = Record<string, unknown>
const isObj = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const bool = (v: unknown) => typeof v === 'boolean'
const str = (v: unknown) => typeof v === 'string' && v.length > 0
const text = (v: unknown) => typeof v === 'string'
const date = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const range = (lo: number, hi: number) => (v: unknown) => num(v) && v >= lo && v <= hi
const oneOf = (...xs: string[]) => (v: unknown) => typeof v === 'string' && xs.includes(v)
const opt = (f: (v: unknown) => boolean) => (v: unknown) => v === undefined || f(v)
const arr = (f: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(f)
const shaped = (shape: Record<string, (v: unknown) => boolean>) => (v: unknown) =>
  isObj(v) && Object.entries(shape).every(([k, f]) => f(v[k]))

const level = (v: unknown) => v === 1 || v === 2 || v === 3
const pain = shaped({
  zone: oneOf('cou', 'epaule', 'dos', 'poignet', 'hanche', 'genou', 'cheville', 'autre', 'main'),
  score: num,
  note: opt(text),
})
const mobOk = shaped({
  version: oneOf('express', 'quotidienne', 'approfondie'),
  level,
  done: arr(str),
  total: num,
  ease: opt(range(1, 5)),
  control: opt(range(1, 5)),
  hard: opt(arr(str)),
  note: opt(text),
})
const logOk = shaped({ id: str, date, origin: oneOf('club', 'solo'), templateCode: opt(str), durationMin: num, rpe: num, pains: arr(pain), mob: opt(mobOk) })
const testOk = shaped({
  id: str,
  date,
  results: (v) => isObj(v) && Object.values(v).every(shaped({ g: opt(num), d: opt(num), v: opt(num) })),
  note: opt(text),
})
const profileOk = shaped({
  startDate: opt(date),
  mobLevel: opt(level),
  mobLevelSince: opt(date),
  deepDay: opt(range(1, 7)),
  sound: opt(bool),
  importedFromBoxe: opt(bool),
})

const damaged = (what: string) => ({ ok: false as const, error: `Sauvegarde abîmée : ${what}.` })

/** Lit un fichier d'Articule ou d'App boxe. N'écrit rien. */
export function parseBackup(json: string): { ok: true; data: AllData; from: Source } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return { ok: false, error: "Ce fichier n'est pas une sauvegarde." }
  }
  if (!isObj(raw)) return { ok: false, error: "Ce fichier n'est pas une sauvegarde." }
  if (raw.app !== 'articule' && raw.app !== 'app-boxe') return { ok: false, error: "Ce fichier ne vient ni d'Articule ni d'App boxe." }
  if (raw.version !== 1) return { ok: false, error: 'Version de sauvegarde non prise en charge.' }
  const from: Source = raw.app

  // App boxe : on ne garde que la mobilité (les séances de boxe ne sont pas lues en détail).
  const allLogs = Array.isArray(raw.logs) ? raw.logs : null
  if (!allLogs) return damaged('routines')
  const logs = from === 'app-boxe' ? allLogs.filter((l) => isObj(l) && typeof l.templateCode === 'string' && l.templateCode.startsWith('MOB')) : allLogs
  if (!logs.every(logOk)) return damaged('routines')
  const tests = (from === 'app-boxe' ? (raw.mobTests ?? []) : raw.tests) as unknown
  if (!Array.isArray(tests) || !tests.every(testOk)) return damaged('bilans')

  const p = isObj(raw.profile) ? raw.profile : {}
  const picked = { startDate: p.startDate, mobLevel: p.mobLevel, mobLevelSince: p.mobLevelSince, ...(from === 'articule' ? { deepDay: p.deepDay, sound: p.sound, importedFromBoxe: p.importedFromBoxe } : {}) }
  if (!profileOk(picked)) return damaged('profil')
  const profile: Profile = { ...DEFAULT_PROFILE }
  for (const [k, v] of Object.entries(picked)) if (v !== undefined) (profile as unknown as Rec)[k] = v
  if (from === 'app-boxe') profile.importedFromBoxe = true

  return { ok: true, from, data: { profile, logs: (logs as SessionLog[]).filter(isMobilityLog), tests: tests as MobilityTest[] } }
}

const byDate = <T extends { date: string; id: string }>(a: T, b: T) => (a.date === b.date ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : a.date < b.date ? -1 : 1)

/** Réunit les données locales et celles d'un fichier : même identifiant = même élément (le fichier gagne). */
export function mergeData(local: AllData, incoming: AllData, from: Source): AllData {
  const union = <T extends { id: string; date: string }>(a: T[], b: T[]) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()].sort(byDate)
  const lp = local.profile
  const ip = incoming.profile
  const higher = (ip.mobLevel ?? 0) > (lp.mobLevel ?? 0)
  const startDate = [lp.startDate, ip.startDate].filter((d): d is string => !!d).sort()[0]
  const profile: Profile = { ...lp }
  if (startDate) profile.startDate = startDate
  if (higher) {
    profile.mobLevel = ip.mobLevel
    if (ip.mobLevelSince) profile.mobLevelSince = ip.mobLevelSince
  }
  if (from === 'app-boxe' || ip.importedFromBoxe) profile.importedFromBoxe = true
  return { profile, logs: union(local.logs, incoming.logs), tests: union(local.tests, incoming.tests) }
}

export const sortByDate = byDate
