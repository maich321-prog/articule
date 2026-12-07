import { DEFAULT_PROFILE, type MobilityTest, type Profile, type SessionLog } from '../domain/types'
import { mergeData, parseBackup, serializeBackup, sortByDate, type AllData, type ImportResult } from './backup'
import * as db from './db'

export interface Store {
  getProfile(): Promise<Profile>
  saveProfile(p: Profile): Promise<void>
  /** Triées par date. */
  listLogs(): Promise<SessionLog[]>
  saveLog(l: SessionLog): Promise<void>
  listTests(): Promise<MobilityTest[]>
  saveTest(t: MobilityTest): Promise<void>
  exportAll(): Promise<string>
  /** Fichier d'Articule ou d'App boxe : réuni avec les données du téléphone, sans doublons. */
  importText(text: string): Promise<ImportResult>
}

const WRITE_FAILED = "Impossible d'enregistrer la sauvegarde. Tes données actuelles sont intactes."

/** Ce que les deux magasins partagent : lecture complète + écriture complète. */
function withBackup(base: Omit<Store, 'exportAll' | 'importText'>, writeAll: (d: AllData) => Promise<void>): Store {
  const readAll = async (): Promise<AllData> => ({ profile: await base.getProfile(), logs: await base.listLogs(), tests: await base.listTests() })
  return {
    ...base,
    async exportAll() {
      return serializeBackup(await readAll())
    },
    async importText(text) {
      const parsed = parseBackup(text)
      if (!parsed.ok) return parsed
      try {
        await writeAll(mergeData(await readAll(), parsed.data, parsed.from))
      } catch {
        return { ok: false, error: WRITE_FAILED }
      }
      return { ok: true, logs: parsed.data.logs.length, tests: parsed.data.tests.length }
    },
  }
}

export async function idbStore(name?: string): Promise<Store> {
  const d = await db.openDB(name)
  return withBackup(
    {
      getProfile: async () => ({ ...DEFAULT_PROFILE, ...(await db.getProfile(d)) }),
      saveProfile: (p) => db.saveProfile(d, p),
      listLogs: async () => (await db.listLogs(d)).sort(sortByDate),
      saveLog: (l) => db.saveLog(d, l),
      listTests: async () => (await db.listTests(d)).sort(sortByDate),
      saveTest: (t) => db.saveTest(d, t),
    },
    (data) => db.writeAll(d, data),
  )
}

export function memoryStore(seed: Partial<AllData> = {}): Store {
  let profile: Profile = { ...DEFAULT_PROFILE, ...seed.profile }
  const logs = new Map((seed.logs ?? []).map((l) => [l.id, structuredClone(l)]))
  const tests = new Map((seed.tests ?? []).map((t) => [t.id, structuredClone(t)]))
  const sorted = <T extends { id: string; date: string }>(m: Map<string, T>) => [...m.values()].map((x) => structuredClone(x)).sort(sortByDate)
  return withBackup(
    {
      getProfile: async () => structuredClone(profile),
      saveProfile: async (p) => {
        profile = structuredClone(p)
      },
      listLogs: async () => sorted(logs),
      saveLog: async (l) => {
        logs.set(l.id, structuredClone(l))
      },
      listTests: async () => sorted(tests),
      saveTest: async (t) => {
        tests.set(t.id, structuredClone(t))
      },
    },
    async (data) => {
      profile = structuredClone(data.profile)
      for (const l of data.logs) logs.set(l.id, structuredClone(l))
      for (const t of data.tests) tests.set(t.id, structuredClone(t))
    },
  )
}
