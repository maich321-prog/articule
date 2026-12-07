// Base du téléphone (IndexedDB) : profil, routines, bilans.
import { openDB as idbOpen, type DBSchema, type IDBPDatabase } from 'idb'
import type { MobilityTest, Profile, SessionLog } from '../domain/types'
import type { AllData } from './backup'

export const DEFAULT_DB_NAME = 'articule'

interface Schema extends DBSchema {
  profile: { key: string; value: Profile }
  logs: { key: string; value: SessionLog; indexes: { date: string } }
  tests: { key: string; value: MobilityTest }
}
export type DB = IDBPDatabase<Schema>

export function openDB(name: string = DEFAULT_DB_NAME): Promise<DB> {
  return idbOpen<Schema>(name, 1, {
    upgrade(db) {
      db.createObjectStore('profile')
      db.createObjectStore('logs', { keyPath: 'id' }).createIndex('date', 'date')
      db.createObjectStore('tests', { keyPath: 'id' })
    },
  })
}

export const getProfile = (db: DB) => db.get('profile', 'me')
export const saveProfile = async (db: DB, p: Profile) => {
  await db.put('profile', p, 'me')
}
export const listLogs = (db: DB) => db.getAll('logs')
export const saveLog = async (db: DB, l: SessionLog) => {
  await db.put('logs', l)
}
export const listTests = (db: DB) => db.getAll('tests')
export const saveTest = async (db: DB, t: MobilityTest) => {
  await db.put('tests', t)
}

/** Écrit tout d'un coup : soit tout passe, soit rien ne change. */
export async function writeAll(db: DB, data: AllData): Promise<void> {
  const tx = db.transaction(['profile', 'logs', 'tests'], 'readwrite')
  await Promise.all([
    tx.objectStore('profile').put(data.profile, 'me'),
    ...data.logs.map((l) => tx.objectStore('logs').put(l)),
    ...data.tests.map((t) => tx.objectStore('tests').put(t)),
    tx.done,
  ])
}
