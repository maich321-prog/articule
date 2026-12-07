// Bilan de mobilité : 9 tests, un par écran, puis les résultats. Tous les mois.
import { useEffect, useState } from 'preact/hooks'
import { frNum, judgeTest, levelAdvice, priorityZones } from '../domain/mobilityPlan'
import type { MobResult, MobilityTest } from '../domain/types'
import { MOB_TESTS, ZONE_LABEL, type MobTestDef } from '../library/mobility'
import { Scale } from './controls'
import { Figure } from './Figure'
import { capitalize, dayDate } from './format'
import { IconClose } from './icons'
import { navigate } from './router'
import { SAVE_ERROR, useApp } from './storeContext'
import './bilan.css'

const CHRONO_MAX = 30
const N = MOB_TESTS.length
type Side = 'g' | 'd'
const SIDE_LABEL: Record<Side, string> = { g: 'Gauche', d: 'Droite' }

const filled = (r: MobResult | undefined) => !!r && (r.g !== undefined || r.d !== undefined || r.v !== undefined)
const num = (s: string) => {
  const v = Number(s.replace(',', '.').trim())
  return s.trim() === '' || !Number.isFinite(v) ? undefined : v
}
const unitText = (t: MobTestDef) => (t.unit === 'note' ? '/2' : ` ${t.unit}`)
function valuesText(t: MobTestDef, r: MobResult): string {
  const u = unitText(t)
  if (!t.sides) return `${frNum(r.v!)}${u}`
  return [r.g !== undefined ? `G ${frNum(r.g)}${u}` : '', r.d !== undefined ? `D ${frNum(r.d)}${u}` : ''].filter(Boolean).join(' · ')
}

export function Bilan({ running }: { running: boolean }) {
  return running ? <BilanRun /> : <BilanHome />
}

function BilanHome() {
  const { today, profile, logs, tests } = useApp()
  const last = [...tests].sort((a, b) => (a.date < b.date ? 1 : -1))[0] as MobilityTest | undefined
  const adv = levelAdvice(today, profile, logs, tests)
  const zones = priorityZones(tests)
  return (
    <main class="screen bilan">
      <div class="row">
        <h1>Bilan</h1>
        {last && adv.testDue && <span class="tag due">À refaire</span>}
      </div>
      {last ? (
        <>
          <p class="dim lead">Dernier bilan : {adv.sinceTest ? `${dayDate(last.date)}, il y a ${adv.sinceTest} jours` : 'aujourd’hui'}</p>
          <ul class="results">
            {MOB_TESTS.filter((t) => filled(last.results[t.id])).map((t) => {
              const v = judgeTest(t.id, last.results[t.id])
              return (
                <li key={t.id} class={v.weak || v.asym ? 'weak' : 'good'}>
                  <div class="row">
                    <b>{t.name}</b>
                    <span>{valuesText(t, last.results[t.id])}</span>
                  </div>
                  <span class="dim">{v.text === 'bon' ? 'Bon' : v.text.charAt(0).toUpperCase() + v.text.slice(1)}</span>
                </li>
              )
            })}
          </ul>
          {zones.length > 0 && (
            <section class="sec">
              <h2>Ce que la routine travaille en plus</h2>
              <p class="dim small">{capitalize(zones.map((z) => ZONE_LABEL[z.zone]).join(', '))} : une série de plus dans la routine quotidienne.</p>
            </section>
          )}
        </>
      ) : (
        <p class="dim lead">Pas encore de bilan. 9 tests, environ 10 minutes : ils montrent où travailler, et la routine s’adapte.</p>
      )}
      <p class="dim small">À refaire toutes les 4 semaines, le matin, avant la routine.</p>
      <button type="button" class="cta" onClick={() => navigate('#/bilan/test')}>
        Commencer le bilan
      </button>
    </main>
  )
}

function BilanRun() {
  const { store, today, refresh } = useApp()
  const [i, setI] = useState(0)
  const [results, setResults] = useState<Record<string, MobResult>>({})
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [chrono, setChrono] = useState<{ side: Side; start: number } | null>(null)
  const [focus, setFocus] = useState<Side>('g')
  const [, setTick] = useState(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const t = MOB_TESTS[i] as MobTestDef | undefined
  const r = t ? results[t.id] : undefined

  // Mise à jour à partir du dernier état : deux saisies rapprochées ne s'écrasent pas.
  const set = (patch: MobResult, id = t?.id) => {
    if (!id) return
    setResults((prev) => {
      const next = { ...prev[id], ...patch }
      for (const k of Object.keys(next) as (keyof MobResult)[]) if (next[k] === undefined) delete next[k]
      return { ...prev, [id]: next }
    })
  }

  function stopChrono(c = chrono) {
    if (!c) return
    const sec = Math.min(CHRONO_MAX, Math.round((Date.now() - c.start) / 1000))
    setChrono(null)
    set({ [c.side]: sec })
  }

  useEffect(() => {
    if (!chrono) return
    const id = setInterval(() => {
      if ((Date.now() - chrono.start) / 1000 >= CHRONO_MAX) stopChrono(chrono)
      else setTick((n) => n + 1)
    }, 100)
    return () => clearInterval(id)
  }, [chrono])

  function go(to: number) {
    if (chrono) stopChrono()
    setFocus('g')
    setI(to)
  }

  async function save() {
    setBusy(true)
    const test: MobilityTest = { id: crypto.randomUUID(), date: today, results, ...(note.trim() ? { note: note.trim() } : {}) }
    try {
      await store.saveTest(test)
      await refresh()
      navigate('#/bilan')
    } catch {
      setBusy(false)
      setError(SAVE_ERROR)
    }
  }

  // Un tap par erreur ne doit pas effacer les tests déjà notés.
  function quit() {
    if (MOB_TESTS.some((x) => filled(results[x.id]))) setConfirm(true)
    else navigate('#/bilan')
  }

  const head = (
    <>
      <div class="bars" aria-hidden="true">
        {MOB_TESTS.map((x, k) => (
          <i key={x.id} class={k === i ? 'current' : filled(results[x.id]) ? 'done' : k < i ? 'skipped' : ''} />
        ))}
      </div>
      <header class="head">
        <span>{t ? `Bilan de mobilité · ${i + 1} / ${N}` : 'Bilan de mobilité'}</span>
        <button type="button" class="iconbtn" aria-label="Quitter le bilan" onClick={quit}>
          <IconClose />
        </button>
      </header>
      {confirm && (
        <div class="sheet-back">
          <section class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="quit-bilan">
            <h2 id="quit-bilan">Quitter le bilan ?</h2>
            <p class="dim">Les tests déjà notés ne seront pas enregistrés.</p>
            <div class="actions">
              <button type="button" class="btn" onClick={() => setConfirm(false)}>
                Continuer
              </button>
              <button type="button" class="btn primary" onClick={() => navigate('#/bilan')}>
                Quitter
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  )

  if (!t) {
    const done = MOB_TESTS.filter((x) => filled(results[x.id]))
    return (
      <main class="bilan-run summary-view">
        {head}
        <div class="body">
          <h1>Résultats du bilan</h1>
          {done.length ? (
            <ul class="summary">
              {done.map((x) => {
                const v = judgeTest(x.id, results[x.id])
                return (
                  <li key={x.id} class={v.weak || v.asym ? 'weak' : 'good'}>
                    <div class="row">
                      <b>{x.name}</b>
                      <span>{valuesText(x, results[x.id])}</span>
                    </div>
                    <span class="dim">{v.text === 'bon' ? 'Bon' : v.text.charAt(0).toUpperCase() + v.text.slice(1)}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p class="dim">Aucun test noté : il n’y a rien à enregistrer.</p>
          )}
          <input class="field" type="text" placeholder="Une remarque (facultatif)" aria-label="Une remarque" value={note} onInput={(e) => setNote(e.currentTarget.value)} />
          {error && (
            <p class="msg error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div class="btns">
          <button type="button" class="btn" onClick={() => go(N - 1)}>
            Retour
          </button>
          <button type="button" class="cta" disabled={!done.length || busy} onClick={save}>
            Enregistrer
          </button>
        </div>
      </main>
    )
  }

  const isChrono = t.id === 'equilibre'
  const isNote = t.unit === 'note'
  const verdict = filled(r) ? judgeTest(t.id, r!) : null
  const elapsed = chrono ? Math.min(CHRONO_MAX, (Date.now() - chrono.start) / 1000) : 0

  const sideCard = (s: Side) => {
    const label = `${SIDE_LABEL[s]} (${isNote ? 'note' : t.unit})`
    const key = `${t.id}.${s}`
    const running = chrono?.side === s
    return (
      <div key={s} class={focus === s || running ? 'side on' : 'side'} onFocusIn={() => setFocus(s)} onClick={() => setFocus(s)}>
        <small>
          {SIDE_LABEL[s]}
          {running ? ' · en cours' : ''}
        </small>
        {isChrono ? (
          <>
            <div class="val">
              <b aria-label={label}>{running ? Math.floor(elapsed) : r?.[s] ?? '–'}</b>
              <span>s</span>
            </div>
            <button type="button" class="btn mini" aria-label={running ? `Arrêter le chrono ${SIDE_LABEL[s].toLowerCase()}` : `Lancer le chrono ${SIDE_LABEL[s].toLowerCase()}`} onClick={() => (running ? stopChrono() : (chrono && stopChrono(), setChrono({ side: s, start: Date.now() })))}>
              {running ? 'Stop' : r?.[s] !== undefined ? 'Refaire' : 'Lancer'}
            </button>
          </>
        ) : isNote ? (
          <Scale label={label} values={[0, 1, 2]} value={r?.[s] as 0 | 1 | 2 | undefined} onPick={(v) => set({ [s]: v })} />
        ) : (
          <div class="val">
            <input
              aria-label={label}
              inputMode="decimal"
              type="text"
              placeholder="–"
              value={drafts[key] ?? (r?.[s] !== undefined ? frNum(r[s]!) : '')}
              onInput={(e) => {
                const v = e.currentTarget.value
                setDrafts((prev) => ({ ...prev, [key]: v }))
                set({ [s]: num(v) })
              }}
            />
            <span>{t.unit}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <main class="bilan-run">
      {head}
      <Figure clip={`test:${t.id}`} side={focus === 'g' ? 1 : -1} class="hero" view={{ scale: 0.8, lift: 0.02, interactive: true }} />
      <div class="body">
        <h1>{t.name}</h1>
        <ol class="how">
          {t.how.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
        {t.sides ? (
          <div class="sides">{(['g', 'd'] as Side[]).map(sideCard)}</div>
        ) : isNote ? (
          <div class="single">
            <Scale label="Note" values={[0, 1, 2]} value={r?.v as 0 | 1 | 2 | undefined} onPick={(v) => set({ v })} ends={['0 : non', '2 : facile']} />
          </div>
        ) : (
          <div class="sides">
            <div class="side on">
              <small>Résultat</small>
              <div class="val">
                <input
                  aria-label={`Résultat (${t.unit})`}
                  inputMode="decimal"
                  type="text"
                  value={drafts[`${t.id}.v`] ?? (r?.v !== undefined ? frNum(r.v) : '')}
                  onInput={(e) => {
                    const v = e.currentTarget.value
                    setDrafts((prev) => ({ ...prev, [`${t.id}.v`]: v }))
                    set({ v: num(v) })
                  }}
                />
                <span>{t.unit}</span>
              </div>
            </div>
          </div>
        )}
        <p class="verdict dim">
          Objectif : {t.targetText}
          {t.sides ? ' de chaque côté' : ''}.{' '}
          {t.sides && (
            <b>
              Écart de {t.asymmetry} {isNote ? 'point' : t.unit} ou plus : à travailler.
            </b>
          )}
        </p>
        {verdict && <p class={verdict.weak || verdict.asym ? 'result weak' : 'result good'}>{verdict.text === 'bon' ? 'Bon résultat.' : `À travailler : ${verdict.text}.`}</p>}
        <p class="dim small read">{t.read}</p>
      </div>
      <div class="btns">
        <button type="button" class="btn" onClick={() => go(i + 1)}>
          Passer
        </button>
        <button type="button" class="cta" disabled={!filled(r) || !!chrono} onClick={() => go(i + 1)}>
          Test suivant
        </button>
      </div>
    </main>
  )
}
