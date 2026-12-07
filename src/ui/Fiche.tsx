// La fiche d'un mouvement : tout ce qu'il faut savoir, en feuille qui monte du bas.
import type { RoutineItem } from '../domain/mobilityPlan'

export function Fiche({ item, onClose }: { item: RoutineItem; onClose: () => void }) {
  const ex = item.exercise
  return (
    <div class="sheet-back" onClick={onClose}>
      <section class="sheet" role="dialog" aria-modal="true" aria-label="Fiche de l’exercice" onClick={(e) => e.stopPropagation()}>
        <div class="grab" />
        <h2>{ex.name}</h2>
        <p class="src">{ex.source === 'formation' ? `Formation${ex.timecode ? ` · ${ex.timecode}` : ''}` : 'Complément'}</p>
        <p>{ex.goal}</p>
        {ex.why && <p class="dim">{ex.why}</p>}
        {item.variant !== 'normale' && (
          <>
            <h3>{item.variant === 'facile' ? 'Ta version aujourd’hui : facile' : 'Ta version aujourd’hui : difficile'}</h3>
            <p>{item.variant === 'facile' ? ex.easier : ex.harder}</p>
          </>
        )}
        <h3>Départ</h3>
        <p>{ex.start}</p>
        <h3>Étapes</h3>
        <ol>
          {ex.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <h3>Respiration</h3>
        <p>{ex.breath}</p>
        <h3>Rythme</h3>
        <p>{ex.tempo}</p>
        <h3>Ce que tu dois sentir</h3>
        <p>{ex.feel}</p>
        <h3>Erreurs à éviter</h3>
        <ul>
          {ex.mistakes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        {item.variant === 'normale' && (
          <>
            <h3>Plus facile</h3>
            <p>{ex.easier}</p>
            <h3>Plus difficile</h3>
            <p>{ex.harder}</p>
          </>
        )}
        <h3>Arrête si</h3>
        <p>{ex.stop}</p>
        {ex.kine && (
          <>
            <h3>À montrer au kiné</h3>
            <p>{ex.kine}</p>
          </>
        )}
        <button type="button" class="close" onClick={onClose}>
          Fermer
        </button>
      </section>
    </div>
  )
}
