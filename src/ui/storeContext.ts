import { createContext } from 'preact'
import { useContext } from 'preact/hooks'
import type { ISODate, MobilityTest, MobLevel, MobVersion, Profile, SessionLog } from '../domain/types'
import type { Store } from '../storage/store'

export const LOAD_ERROR = "Impossible de lire tes données. Ferme l'app et rouvre-la."
export const SAVE_ERROR = "Impossible d'enregistrer. Tes données actuelles sont intactes. Réessaie."

export interface AppData {
  profile: Profile
  logs: SessionLog[]
  tests: MobilityTest[]
}

/** Séance finie (ou quittée), en attente de l'écran de fin. Gardée en mémoire seulement. */
export interface SeanceResult {
  version: MobVersion
  level: MobLevel
  /** Ids des mouvements faits, dans l'ordre de la routine. */
  done: string[]
  total: number
  durationMin: number
  startedAt: number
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
