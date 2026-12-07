// Aujourd'hui : la routine conseillée ce matin, la semaine, le niveau.
import { useState } from 'preact/hooks'
import { weekdayOf } from '../domain/dates'
import { buildRoutine, easeReason, LEVEL_LABEL, levelAdvice, priorityZones, regularity, suggestVersion, VERSION_LABEL } from '../domain/mobilityPlan'
import type { MobVersion } from '../domain/types'
import { Figure } from './Figure'
import { DAY_LETTERS, longDate, plural } from './format'
import { SAVE_ERROR, useApp } from './storeContext'
import './today.css'

const VERSIONS: MobVersion[] = ['express', 'quotidienne', 'approfondie']
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export function Today() {
  const { today, profile, logs, tests } = useApp()
  const suggested = suggestVersion(today, profile, logs)
  const [picked, setPicked] = useState<MobVersion | null>(null)
  const [imported, setImported] = useState('')
  const version = picked ?? suggested.version
  const level = profile.mobLevel ?? 1
  const opts = { ease: !!easeReason(today, logs), priorities: priorityZones(tests).map((p) => p.zone) }
  const routines = Object.fromEntries(VERSIONS.map((v) => [v, buildRoutine(v, level, opts)])) as Record<MobVersion, ReturnType<typeof buildRoutine>>
  const routine = routines[version]
  const reg = regularity(today, logs)
  const adv = levelAdvice(today, profile, logs, tests)
  const firstLaunch = !logs.length && !tests.length && !profile.importedFromBoxe && !profile.importDismissed

  const why = version === suggested.version ? `Conseillée ce matin : ${lowerFirst(suggested.why)}` : `Conseillée ce matin : ${VERSION_LABEL[suggested.version]}.`
  const okCount = adv.criteria?.filter((c) => c.ok).length ?? 0
  const levelRight = adv.testDue ? 'Bilan à faire' : adv.criteria ? `${okCount} critères sur 5 pour le niveau ${level + 1}` : 'Niveau le plus haut'

  return (
    <main class="screen today">
      <header class="top">
        <b>Articule</b>
        <span>{longDate(today)}</span>
      </header>

      <Figure clip="cars_epaule" class="hero" label="Bonhomme qui fait tourner son épaule" view={{ scale: 0.56, lift: 0.02, interactive: false }} />

      <div class="title">
        <h1>{VERSION_LABEL[version]}</h1>
        <p class="dim">
          {routine.minutes} min · {routine.items.length} mouvements, du cou aux orteils
        </p>
      </div>

      <div class="seg" role="group" aria-label="Version de la routine">
        {VERSIONS.map((v) => (
          <button key={v} type="button" aria-pressed={v === version} onClick={() => setPicked(v)}>
            {VERSION_LABEL[v]}
            <small>{routines[v].minutes} min</small>
          </button>
        ))}
      </div>
      <p class="why dim">{why}</p>
      <a class="cta" href={`#/seance/${version}`}>
        Commencer
      </a>

      {firstLaunch && <ImportCard onDone={setImported} />}
      {imported && (
        <p class="msg imported" role="status">
          {imported}
        </p>
      )}

      <section class="week" aria-label="Ta semaine">
        <div class="row">
          <h2>{reg.streak > 1 ? `${reg.streak} matins d’affilée` : reg.streak === 1 ? '1 matin' : 'Ta semaine'}</h2>
          <span class="dim">{reg.last7} sur 7 cette semaine</span>
        </div>
        <div class="days">
          {reg.grid.slice(-7).map((d) => (
            <i key={d.date} class={[d.done && 'done', d.date === today && 'today'].filter(Boolean).join(' ')} aria-label={d.done ? 'fait' : 'pas fait'}>
              {DAY_LETTERS[weekdayOf(d.date) - 1]}
            </i>
          ))}
        </div>
      </section>

      <div class="lvl">
        <b>
          Niveau {level} · {LEVEL_LABEL[level]}
        </b>
        <a href={adv.testDue ? '#/bilan' : '#/suivi'}>{levelRight}</a>
      </div>
    </main>
  )
}

function ImportCard({ onDone }: { onDone: (msg: string) => void }) {
  const { store, profile, refresh } = useApp()
  const [error, setError] = useState('')

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const r = await store.importText(await file.text())
    if (!r.ok) return setError(r.error)
    onDone(`${plural(r.logs, 'routine')} et ${plural(r.tests, 'bilan')} repris d’App boxe.`)
    await refresh()
  }

  async function later() {
    try {
      await store.saveProfile({ ...profile, importDismissed: true })
      await refresh()
    } catch {
      setError(SAVE_ERROR)
    }
  }

  return (
    <section class="card import">
      <h2>Reprendre ton historique d’App boxe</h2>
      <p class="dim">Dans App boxe : Réglages, puis Exporter mes données.</p>
      <p class="dim">Ici : importe le fichier reçu. Tes routines et tes bilans reviennent.</p>
      <div class="actions">
        <label class="btn primary">
          Importer le fichier
          <input class="sr-only" type="file" accept=".json,application/json" onChange={onFile} />
        </label>
        <button type="button" class="btn" onClick={later}>
          Plus tard
        </button>
      </div>
      {error && (
        <p class="msg error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
