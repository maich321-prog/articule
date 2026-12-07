// Données d'essai partagées par plusieurs tests.
import type { SessionLog } from '../src/domain/types'

export const mobLog = (id: string, date: string): SessionLog => ({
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
