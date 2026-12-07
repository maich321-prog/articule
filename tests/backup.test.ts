import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { mergeData, parseBackup, serializeBackup } from '../src/storage/backup'
import { idbStore, memoryStore } from '../src/storage/store'
import { DEFAULT_PROFILE, type SessionLog } from '../src/domain/types'

const mobLog = (id: string, date: string): SessionLog => ({
  id, date, origin: 'solo', templateCode: 'MOBQ', durationMin: 14, rpe: 2, pains: [],
  mob: { version: 'quotidienne', level: 1, done: ['cars_cou'], total: 1, ease: 4, control: 4 },
})

/** Sauvegarde d'App boxe : 2 séances de boxe, 2 routines de mobilité, 1 bilan, niveau 2. */
export const BOXE_FILE = JSON.stringify({
  app: 'app-boxe',
  version: 1,
  exportedAt: '2026-12-06T08:00:00.000Z',
  profile: {
    birthYear: 2008, startWeightKg: 55, targetWeightKg: 58, weightPlanStart: '2026-11-01', gainKgPerWeek: 0.25,
    fightFormat: { rounds: 3, roundSec: 120, restSec: 60 }, clubSlots: [], soloEarliest: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null },
    restDay: 7, shoulderRestriction: false, partnerAvailable: false, startDate: '2026-11-29', mobLevel: 2, mobLevelSince: '2026-12-01',
  },
  checks: [],
  logs: [
    { id: 'b1', date: '2026-12-01', origin: 'club', durationMin: 90, rpe: 7, pains: [] },
    { id: 'b2', date: '2026-12-03', origin: 'solo', templateCode: 'T1_garde', durationMin: 45, rpe: 6, pains: [{ zone: 'main', score: 2 }] },
    mobLog('m1', '2026-12-04'),
    mobLog('m2', '2026-12-05'),
  ],
  events: [],
  tests: [{ id: 'f1', date: '2026-12-02', kind: '1km', value: 240 }],
  mobTests: [{ id: 'bt1', date: '2026-12-05', results: { equilibre: { g: 24, d: 17 } } }],
})

describe('sauvegarde', () => {
  it('export puis import : mêmes données', async () => {
    const a = memoryStore({ logs: [mobLog('m1', '2026-12-04')], tests: [{ id: 't', date: '2026-12-05', results: { squat: { v: 3 } } }] })
    const text = await a.exportAll()
    expect(JSON.parse(text).app).toBe('articule')
    const b = memoryStore()
    expect(await b.importText(text)).toMatchObject({ ok: true })
    expect(await b.listLogs()).toEqual(await a.listLogs())
    expect(await b.listTests()).toEqual(await a.listTests())
  })

  it('reprend seulement la mobilité d’une sauvegarde App boxe, avec le niveau', async () => {
    const s = memoryStore()
    const r = await s.importText(BOXE_FILE)
    expect(r).toEqual({ ok: true, logs: 2, tests: 1 })
    expect((await s.listLogs()).map((l) => l.id)).toEqual(['m1', 'm2'])
    expect((await s.listTests()).map((t) => t.id)).toEqual(['bt1'])
    const p = await s.getProfile()
    expect(p).toMatchObject({ mobLevel: 2, mobLevelSince: '2026-12-01', startDate: '2026-11-29', importedFromBoxe: true, deepDay: 7, sound: true })
  })

  it('importer deux fois ne crée pas de doublons et garde les routines locales', async () => {
    const s = memoryStore({ logs: [mobLog('local', '2026-12-06')] })
    await s.importText(BOXE_FILE)
    await s.importText(BOXE_FILE)
    expect((await s.listLogs()).map((l) => l.id)).toEqual(['m1', 'm2', 'local'])
  })

  it('garde les réglages locaux et le plus haut niveau', () => {
    const local = { profile: { ...DEFAULT_PROFILE, deepDay: 6 as const, sound: false, mobLevel: 3 as const, mobLevelSince: '2026-12-06' }, logs: [], tests: [] }
    const incoming = { profile: { ...DEFAULT_PROFILE, mobLevel: 2 as const, mobLevelSince: '2026-12-01', startDate: '2026-11-01' }, logs: [], tests: [] }
    expect(mergeData(local, incoming, 'articule').profile).toEqual({ deepDay: 6, sound: false, mobLevel: 3, mobLevelSince: '2026-12-06', startDate: '2026-11-01' })
  })

  it('fichier illisible ou étranger : message clair, rien n’est écrit', async () => {
    const s = memoryStore({ logs: [mobLog('local', '2026-12-06')] })
    expect(await s.importText('hello')).toEqual({ ok: false, error: "Ce fichier n'est pas une sauvegarde." })
    expect(await s.importText('{"app":"autre","version":1}')).toEqual({ ok: false, error: "Ce fichier ne vient ni d'Articule ni d'App boxe." })
    const broken = JSON.parse(BOXE_FILE)
    broken.mobTests = [{ id: 'x', date: 'hier', results: {} }]
    expect(await s.importText(JSON.stringify(broken))).toEqual({ ok: false, error: 'Sauvegarde abîmée : bilans.' })
    expect((await s.listLogs()).map((l) => l.id)).toEqual(['local'])
  })

  it('serializeBackup / parseBackup', () => {
    const text = serializeBackup({ profile: DEFAULT_PROFILE, logs: [], tests: [] }, new Date('2026-12-07T07:00:00Z'))
    const r = parseBackup(text)
    expect(r).toMatchObject({ ok: true, from: 'articule' })
  })
})

describe('base du téléphone', () => {
  it('enregistre et relit profil, routines, bilans', async () => {
    const s = await idbStore('articule-test-' + Math.random())
    expect(await s.getProfile()).toEqual(DEFAULT_PROFILE)
    await s.saveProfile({ ...DEFAULT_PROFILE, mobLevel: 2 })
    await s.saveLog(mobLog('b', '2026-12-05'))
    await s.saveLog(mobLog('a', '2026-12-04'))
    await s.saveTest({ id: 't', date: '2026-12-05', results: {} })
    expect((await s.getProfile()).mobLevel).toBe(2)
    expect((await s.listLogs()).map((l) => l.id)).toEqual(['a', 'b'])
    expect(await s.listTests()).toHaveLength(1)
    expect(await s.importText(BOXE_FILE)).toMatchObject({ ok: true })
    expect((await s.listLogs()).map((l) => l.id)).toEqual(['a', 'm1', 'b', 'm2'])
  })
})
