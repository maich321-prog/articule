import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import { MOB_CODE } from '../domain/mobilityPlan'
import type { ISODate, MobilityTest, MobLevel, MobVersion, Profile, SessionLog } from '../domain/types'
import type { Store } from '../storage/store'

export const LOAD_ERROR = "Impossible de lire tes données. Ferme l'app et rouvre-la."
export const SAVE_ERROR = "Impossible d'enregistrer. Tes données actuelles sont intactes. Réessaie."

export interface AppData {
  profile: Profile
  logs: SessionLog[]
  tests: MobilityTest[]
}

/** Séance finie (ou quittée). Déjà enregistrée (`logId`) ; l'écran de fin la complète. */
export interface SeanceResult {
  logId: string
  version: MobVersion
  level: MobLevel
  /** Ids des mouvements faits, dans l'ordre de la routine. */
  done: string[]
  total: number
  durationMin: number
  startedAt: number
}

/** La routine telle qu'elle est enregistrée dès la fin de la séance, sans le ressenti. */
export function seanceLog(r: SeanceResult, date: ISODate): SessionLog {
  return {
    id: r.logId, date, origin: 'solo', templateCode: MOB_CODE[r.version], durationMin: r.durationMin, rpe: 2, pains: [],
    mob: { version: r.version, level: r.level, done: r.done, total: r.total },
  }
}

/** Ce que chaque écran reçoit : le magasin, la date du jour, les données lues et de quoi les relire. */
export interface AppCtx extends AppData {
  store: Store
  today: ISODate
  refresh(): Promise<void>
  seance: SeanceResult | null
  setSeance(r: SeanceResult | null): void
}

export const AppContext = createContext<AppCtx | null>(null)

export function useApp(): AppCtx {
  const c = useContext(AppContext)
  if (!c) throw new Error('AppContext manquant')
  return c
}
