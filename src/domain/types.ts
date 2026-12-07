// Types d'Articule. Les routines et les bilans gardent la forme d'App boxe (import/export compatibles).
export type ISODate = string // 'AAAA-MM-JJ'
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7 // 1 = lundi, 7 = dimanche

export type MobVersion = 'express' | 'quotidienne' | 'approfondie'
export type MobLevel = 1 | 2 | 3

export interface Profile {
  startDate?: ISODate
  mobLevel?: MobLevel
  mobLevelSince?: ISODate
  /** Jour de la version approfondie (7 = dimanche par défaut). */
  deepDay: Weekday
  /** Son du minuteur. */
  sound: boolean
  /** Historique d'App boxe déjà repris. */
  importedFromBoxe?: boolean
  /** Carte « Reprendre ton historique d'App boxe » fermée avec « Plus tard ». */
  importDismissed?: boolean
}

export const DEFAULT_PROFILE: Profile = { deepDay: 7, sound: true }

/** Détail d'une routine de mobilité (rangé dans SessionLog.mob). */
export interface MobSession {
  version: MobVersion
  level: MobLevel
  /** Exercices faits (ids) et nombre d'exercices prévus. */
  done: string[]
  total: number
  /** Après la routine : 1 = très raide, 5 = très libre. */
  ease?: 1 | 2 | 3 | 4 | 5
  /** Contrôle ressenti : 1 = je compense partout, 5 = chaque articulation bouge seule. */
  control?: 1 | 2 | 3 | 4 | 5
  /** Exercices difficiles (ids). */
  hard?: string[]
  note?: string
}

export type PainZone = 'cou' | 'epaule' | 'dos' | 'poignet' | 'hanche' | 'genou' | 'cheville' | 'autre' | 'main'

export interface PainEntry {
  zone: PainZone
  /** 1 à 10. */
  score: number
  note?: string
}

/** Une routine faite (même forme qu'une séance d'App boxe). */
export interface SessionLog {
  id: string
  date: ISODate
  origin: 'club' | 'solo'
  templateCode?: string
  durationMin: number
  rpe: number
  pains: PainEntry[]
  mob?: MobSession
}

/** Bilan de mobilité : un résultat par test (g = gauche, d = droite, v = valeur unique). */
export interface MobResult {
  g?: number
  d?: number
  v?: number
}
export interface MobilityTest {
  id: string
  date: ISODate
  results: Record<string, MobResult>
  note?: string
}
