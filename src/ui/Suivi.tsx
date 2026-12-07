// Suivi : la régularité sur 28 jours, le chemin vers le niveau suivant, les dernières routines.
import { weekdayOf } from '../domain/dates'
import { counts, LEVEL_LABEL, levelAdvice, priorityZones, regularity, VERSION_LABEL } from '../domain/mobilityPlan'
import type { MobLevel, SessionLog } from '../domain/types'
import { ZONE_LABEL } from '../library/mobility'
import { capitalize, DAY_LETTERS, dayDate } from './format'
import { IconOk, IconTodo } from './icons'
import { useApp } from './storeContext'
import './suivi.css'

function detail(l: SessionLog): string {
  if (l.mob?.note) return `« ${l.mob.note} »`
  return [`${l.durationMin} min`, l.mob?.control !== undefined ? `contrôle ${l.mob.control}` : ''].filter(Boolean).join(' · ')
}

export function Suivi() {
  const { today, profile, logs, tests } = useApp()
  const reg = regularity(today, logs)
  const adv = levelAdvice(today, profile, logs, tests)
  const zones = priorityZones(tests)
  // Toutes les routines dans l'historique, même partielles (elles ne comptent pas dans la série).
  const recent = logs.filter((l) => l.mob && l.date <= today).slice(-10).reverse()
  const lead = weekdayOf(reg.grid[0].date) - 1

  return (
    <main class="screen suivi">
      <div class="row">
        <h1>Suivi</h1>
        <span class="dim">28 derniers jours</span>
      </div>
      <div class="big">
        <b>{reg.streak}</b>
        <span>matins d’affilée · {reg.last28} sur 28</span>
      </div>
      <div class="grid" aria-label={`${reg.last28} matins sur les 28 derniers jours`}>
        {DAY_LETTERS.map((d, i) => (
          <span key={`h${i}`} class="h" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <i key={`e${i}`} class="empty" />
        ))}
        {reg.grid.map((d) => (
          <i key={d.date} class={[d.done && 'done', d.date === today && 'today'].filter(Boolean).join(' ')} title={dayDate(d.date)} />
        ))}
      </div>

      <section class="sec">
        <div class="row">
          <h2>
            Niveau {adv.level} · {LEVEL_LABEL[adv.level]}
          </h2>
          <span class="dim small">{adv.level < 3 ? `vers ${LEVEL_LABEL[(adv.level + 1) as MobLevel]}` : 'Niveau le plus haut'}</span>
        </div>
        {adv.criteria && (
          <ul class="crit">
            {adv.criteria.map((c) => (
              <li key={c.label} class={c.ok ? 'ok' : 'no'}>
                {c.ok ? <IconOk /> : <IconTodo />}
                <span>{c.label}</span>
              </li>
            ))}
          </ul>
        )}
        {adv.ease && <p class="dim small ease">{adv.ease}</p>}
        {adv.testDue && (
          <a class="btn wide due" href="#/bilan">
            Faire le bilan de mobilité
          </a>
        )}
      </section>

      {zones.length > 0 && (
        <section class="sec">
          <h2>À travailler en priorité</h2>
          <ul class="zones">
            {zones.map((z) => (
              <li key={z.zone}>
                <b>{capitalize(ZONE_LABEL[z.zone])}</b>
                <span class="dim">{z.why}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section class="sec">
        <h2>Dernières routines</h2>
        {recent.length ? (
          <ul class="hist">
            {recent.map((l) => (
              <li key={l.id}>
                <span class="what">
                  {dayDate(l.date)} · {l.mob ? VERSION_LABEL[l.mob.version] : 'Routine'}
                  {!counts(l) && <em class="tag">partielle</em>}
                </span>
                <span class="dim">{detail(l)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p class="dim">Pas encore de routine. Ta première arrive demain matin.</p>
        )}
      </section>
    </main>
  )
}
