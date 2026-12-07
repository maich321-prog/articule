// La routine de ce matin, la même sur l'accueil et dans la séance.
import { buildRoutine, easeReason, priorityZones, type Routine } from '../domain/mobilityPlan'
import type { MobVersion } from '../domain/types'
import type { AppData } from './storeContext'

export function routineFor({ profile, logs, tests }: AppData, today: string, version: MobVersion): Routine {
  return buildRoutine(version, profile.mobLevel ?? 1, { ease: !!easeReason(today, logs), priorities: priorityZones(tests).map((p) => p.zone) })
}
