// Fin de séance : comment ça s'est passé, puis on enregistre la routine.
import { useState } from 'preact/hooks'
import { bestStreak, counts, levelAdvice, MOB_CODE, regularity, VERSION_LABEL } from '../domain/mobilityPlan'
import type { MobLevel, MobSession, PainZone, SessionLog } from '../domain/types'
import { MOB_EXERCISES } from '../library/mobility'
import { Chips, Scale } from './controls'
import { IconCheck } from './icons'
import { navigate } from './router'
import { SAVE_ERROR, useApp } from './storeContext'
import './fin.css'

type Score = 1 | 2 | 3 | 4 | 5
const SCORES: Score[] = [1, 2, 3, 4, 5]
const ZONES: { value: PainZone; label: string }[] = [
  { value: 'cou', label: 'Cou' },
  { value: 'epaule', label: 'Épaule' },
  { value: 'dos', label: 'Dos' },
  { value: 'poignet', label: 'Poignet' },
  { value: 'hanche', label: 'Hanche' },
  { value: 'genou', label: 'Genou' },
  { value: 'cheville', label: 'Cheville' },
  { value: 'autre', label: 'Autre' },
]
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export function Fin() {
  const app = useApp()
  const { store, today, profile, logs, tests } = app
  const [res] = useState(app.seance)
  const [ease, setEase] = useState<Score>()
  const [control, setControl] = useState<Score>()
  const [hard, setHard] = useState<string[]>([])
  const [pain, setPain] = useState(false)
  const [zones, setZones] = useState<PainZone[]>([])
  const [score, setScore] = useState(3)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [levelUp, setLevelUp] = useState<MobLevel | null>(null)

  if (!res) {
    navigate('#/')
    return null
  }

  const mob: MobSession = { version: res.version, level: res.level, done: res.done, total: res.total }
  const full = res.done.length === res.total
  // Le matin d'aujourd'hui compte déjà dans la série affichée, s'il compte.
  const preview: SessionLog = { id: 'apercu', date: today, origin: 'solo', templateCode: MOB_CODE[res.version], durationMin: res.durationMin, rpe: 2, pains: [], mob }
  const withToday = counts(preview) ? [...logs, preview] : logs
  const streak = regularity(today, withToday).streak
  const record = bestStreak(withToday)

  async function save() {
    if (!ease || !control || busy) return
    setBusy(true)
    const log: SessionLog = {
      ...preview,
      id: crypto.randomUUID(),
      pains: pain ? zones.map((zone) => ({ zone, score })) : [],
      mob: { ...mob, ease, control, ...(hard.length ? { hard } : {}), ...(note.trim() ? { note: note.trim() } : {}) },
    }
    try {
      await store.saveLog(log)
      app.setSeance(null)
      await app.refresh()
    } catch {
      setBusy(false)
      return setError(SAVE_ERROR)
    }
    const adv = levelAdvice(today, profile, [...logs, log], tests)
    if (counts(log) && adv.canLevelUp) setLevelUp((adv.level + 1) as MobLevel)
    else navigate('#/')
  }

  async function passLevel(level: MobLevel) {
    try {
      await store.saveProfile({ ...profile, mobLevel: level, mobLevelSince: today })
      await app.refresh()
      navigate('#/')
    } catch {
      setError(SAVE_ERROR)
    }
  }

  if (levelUp)
    return (
      <main class="screen fin">
        <div class="done">
          <span class="ok">
            <IconCheck />
          </span>
          <div>
            <h1>Tu peux passer au niveau {levelUp}</h1>
            <p class="dim">Tous les critères sont remplis. Les doses montent un peu, le contrôle reste la priorité.</p>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="btn" onClick={() => navigate('#/')}>
            Plus tard
          </button>
          <button type="button" class="btn primary" onClick={() => passLevel(levelUp)}>
            Passer
          </button>
        </div>
        {error && (
          <p class="msg error" role="alert">
            {error}
          </p>
        )}
      </main>
    )

  return (
    <main class="screen fin">
      <div class="done">
        <span class={full ? 'ok' : 'ok part'}>
          <IconCheck />
        </span>
        <div>
          <h1>{full ? 'Routine faite' : 'Routine arrêtée'}</h1>
          <p class="dim">
            {VERSION_LABEL[res.version]} · {res.durationMin} min · {res.done.length} sur {res.total}
          </p>
        </div>
      </div>
      <div class="streak">
        <span>Matins d’affilée</span>
        <span>
          <b>{streak}</b> (record : {record})
        </span>
      </div>

      <section class="q">
        <h2>Comment tu te sentais ?</h2>
        <Scale label="Comment tu te sentais ?" values={SCORES} value={ease} onPick={setEase} ends={['Raide', 'Libre']} />
      </section>
      <section class="q">
        <h2>Ton contrôle</h2>
        <Scale label="Ton contrôle" values={SCORES} value={control} onPick={setControl} ends={['Je compense', 'Bien isolé']} />
      </section>
      <section class="q">
        <h2>Un exercice difficile ?</h2>
        <Chips
          label="Un exercice difficile ?"
          options={res.done.map((id) => ({ value: id, label: MOB_EXERCISES[id]?.short ?? MOB_EXERCISES[id]?.name ?? id }))}
          isOn={(v) => hard.includes(v)}
          onToggle={(v) => setHard(toggle(hard, v))}
        />
      </section>
      <section class="q">
        <h2>Une douleur ?</h2>
        <Chips
          label="Une douleur ?"
          options={[
            { value: 'non', label: 'Non' },
            { value: 'oui', label: 'Oui, je précise' },
          ]}
          isOn={(v) => (v === 'oui') === pain}
          onToggle={(v) => setPain(v === 'oui')}
        />
        {pain && (
          <div class="pain">
            <h3>Où ?</h3>
            <Chips label="Où ?" options={ZONES} isOn={(v) => zones.includes(v)} onToggle={(v) => setZones(toggle(zones, v))} />
            <label class="range">
              <span>
                Intensité <b>{score}</b>/10
              </span>
              <input type="range" min={1} max={10} step={1} value={score} onInput={(e) => setScore(Number(e.currentTarget.value))} />
            </label>
            {score >= 3 && <p class="dim small">Demain, la routine passe en version douce. Si la douleur reste, montre-la au kiné.</p>}
          </div>
        )}
      </section>
      <section class="q">
        <input class="field" type="text" placeholder="Une sensation à noter (facultatif)" aria-label="Une sensation à noter" value={note} onInput={(e) => setNote(e.currentTarget.value)} />
      </section>

      {error && (
        <p class="msg error" role="alert">
          {error}
        </p>
      )}
      <div class="save">
        <button type="button" class="cta" disabled={!ease || !control || busy || (pain && !zones.length)} onClick={save}>
          Enregistrer
        </button>
        {(!ease || !control || (pain && !zones.length)) && (
          <p class="dim small">{!ease || !control ? 'Choisis ta raideur et ton contrôle pour enregistrer.' : 'Dis où tu as mal pour enregistrer.'}</p>
        )}
      </div>
    </main>
  )
}
