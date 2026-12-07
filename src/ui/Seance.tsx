// La séance : un mouvement par écran, le bonhomme en grand. Un mouvement fini attend « Ensuite » : on passe au suivant quand on est prêt.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { doseText, VERSION_LABEL, type RoutineItem } from '../domain/mobilityPlan'
import { counterText, planFor, repsPosition, segmentSide, startTimer, tickTimer, type RepsPlan, type Side, type TimePlan, type TimerState } from '../domain/session'
import type { MobVersion } from '../domain/types'
import { CLIPS } from '../three/clips'
import type { S } from '../three/rig'
import type { Stage, View } from '../three/stage'
import { navigate } from './router'
import { beep, keepAwake, unlockAudio } from './audio'
import { Fiche } from './Fiche'
import { Figure } from './Figure'
import { IconCheck, IconClose, IconFiche, IconNext, IconOrbit, IconPrev, IconTimer, IconTourner } from './icons'
import { routineFor } from './routine'
import { seanceLog, useApp, type SeanceResult } from './storeContext'
import './seance.css'

const SWIPE_PX = 60
const VIEW_LABEL: Record<View, string> = { face: 'Vue de face', profil: 'Vue de profil', 'trois-quarts': 'Vue de trois-quarts' }

const sideOf = (s: Side): S => (s === 'gauche' ? 1 : -1)
const sideText = (s: Side) => (s === 'droite' ? 'côté droit' : s === 'gauche' ? 'côté gauche' : '')
const clock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec - 1e-6))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

interface Runtime {
  elapsed: number
  timer: TimerState | null
  last: number
  /** Phase à reprendre après une pause. */
  pausedFrom: 'countdown' | 'running'
}
const fresh = (plan: RepsPlan | TimePlan): Runtime => ({ elapsed: 0, timer: plan.kind === 'time' ? startTimer(plan) : null, last: Date.now(), pausedFrom: 'running' })

export function Seance({ version }: { version: MobVersion }) {
  const app = useApp()
  const routine = useMemo(() => routineFor(app, app.today, version), [])
  const items = routine.items
  const N = items.length
  const [idx, setIdx] = useState(0)
  const [done, setDone] = useState<ReadonlySet<number>>(new Set())
  const [, setTick] = useState(0)
  const [sheet, setSheet] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const startedAt = useRef(Date.now())
  const rt = useRef<Runtime>(fresh(planFor(items[0])))
  const touch = useRef<{ x: number; y: number } | null>(null)
  /** Deux doigts posés (pincement pour zoomer) : ce geste n'est pas un glissé. */
  const pinching = useRef(false)

  const item = items[idx]
  const plan = useMemo(() => planFor(item), [item])
  // Les boucles (minuteur, 3D) lisent toujours l'état le plus récent.
  const live = useRef({ idx, plan, item, done, paused: false })
  live.current = { idx, plan, item, done, paused: sheet || confirm }

  const finishing = useRef(false)

  function goTo(i: number) {
    if (i < 0 || i >= N) return
    rt.current = fresh(planFor(items[i]))
    setIdx(i)
  }

  async function finish(d: ReadonlySet<number>) {
    if (d.size === 0) return setConfirm(true)
    if (finishing.current) return // un seul enregistrement, même si on tape deux fois
    finishing.current = true
    const res: SeanceResult = {
      logId: crypto.randomUUID(),
      version,
      level: routine.level,
      done: items.filter((_, i) => d.has(i)).map((it) => it.exercise.id),
      total: N,
      durationMin: Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)),
      startedAt: startedAt.current,
    }
    // Enregistrée tout de suite : si l'app se ferme sur l'écran de fin, la routine reste.
    try {
      await app.store.saveLog(seanceLog(res, app.today))
      await app.refresh()
    } catch {
      // L'écran de fin réessaiera avec « Enregistrer ».
    }
    app.setSeance(res)
    navigate('#/fin')
  }

  function markDone(i: number, auto: boolean) {
    const d = new Set(live.current.done)
    d.add(i)
    live.current.done = d
    setDone(d)
    if (auto) return // fini tout seul : on attend « Ensuite »
    if (i === N - 1) finish(d)
    else goTo(i + 1)
  }

  const next = () => (idx === N - 1 ? finish(done) : goTo(idx + 1))

  // Horloge de la séance : compteur de tours et minuteur. Jamais de passage automatique au suivant.
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now()
      const r = rt.current
      const dt = Math.min(1, (now - r.last) / 1000)
      r.last = now
      const { idx: i, plan: p, paused } = live.current
      if (paused) return
      if (p.kind === 'reps') {
        r.elapsed += dt
        if (repsPosition(p, r.elapsed).done && !live.current.done.has(i)) markDone(i, true)
      } else if (r.timer) {
        const { state, events } = tickTimer(p, r.timer, dt)
        r.timer = state
        if (app.profile.sound) for (const e of events) beep(e === 'end' ? 'fin' : 'debut')
        if (events.includes('end') && !live.current.done.has(i)) markDone(i, true)
      }
      setTick((t) => t + 1)
    }, 100)
    return () => clearInterval(id)
  }, [])

  // Le bonhomme suit le compteur image par image.
  useEffect(() => {
    if (!stage) return
    let raf = 0
    const draw = () => {
      const { plan: p, item: it, paused } = live.current
      const id = it.exercise.id
      const r = rt.current
      if (p.kind === 'reps') {
        const e = r.elapsed + (paused ? 0 : Math.min(0.1, (Date.now() - r.last) / 1000))
        const pos = repsPosition(p, e)
        const perLoop = CLIPS[id]?.repsPerLoop ?? 1
        let progress = (((pos.rep - 1) % perLoop) + pos.progress) / perLoop
        if (pos.dir === 2) progress = 1 - progress
        stage.play(id, { side: sideOf(pos.side), progress })
      } else {
        const t = r.timer
        stage.play(id, { side: sideOf(segmentSide(p, t?.segment ?? 0)), holdStill: paused || t?.phase !== 'running' })
      }
    }
    const loop = () => {
      raf = requestAnimationFrame(loop)
      draw()
    }
    // Une première image tout de suite (le bon mouvement même si l'écran ne rafraîchit pas encore).
    draw()
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [stage, idx])

  // Écran allumé pendant la séance.
  useEffect(() => {
    let release: (() => void) | null = null
    let gone = false
    keepAwake().then((r) => (gone ? r() : (release = r)))
    return () => {
      gone = true
      release?.()
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 1600)
    return () => clearTimeout(t)
  }, [toast])

  // Premier écran : rappeler qu'on peut tourner autour du bonhomme.
  useEffect(() => {
    if (stage) setToast('Glisse pour tourner autour')
  }, [stage])

  function onTouchStart(e: TouchEvent) {
    if (e.touches.length > 1) pinching.current = true
    const t = e.touches[0]
    touch.current = t && !pinching.current ? { x: t.clientX, y: t.clientY } : null
  }
  function onTouchEnd(e: TouchEvent) {
    const s = touch.current
    const t = e.changedTouches[0]
    touch.current = null
    if (pinching.current) {
      if (e.touches.length === 0) pinching.current = false // tous les doigts levés : fin du pincement
      return
    }
    if (!s || !t || sheet || confirm) return
    const dx = t.clientX - s.x
    const dy = t.clientY - s.y
    if (Math.abs(dy) < SWIPE_PX || Math.abs(dy) < Math.abs(dx) * 1.5) return
    if (dy < 0) next()
    else goTo(idx - 1)
  }

  const ex = item.exercise
  const r = rt.current
  let big = ''
  let small = ''
  let bar: number | null = null
  if (plan.kind === 'reps') {
    const pos = repsPosition(plan, r.elapsed)
    const c = counterText(pos, plan)
    big = c.big
    small = pos.done ? 'Fait' : c.small
  } else {
    const t = r.timer!
    big = clock(t.left)
    const where = [sideText(segmentSide(plan, t.segment)), plan.sets > 1 ? `série ${Math.floor(t.segment / plan.sides.length) + 1}/${plan.sets}` : ''].filter(Boolean).join(' · ')
    small = t.phase === 'countdown' ? 'Prêt ?' : t.phase === 'paused' ? 'En pause' : t.phase === 'finished' ? 'Fait' : where || 'tiens la position'
    bar = t.phase === 'countdown' ? 0 : t.phase === 'finished' ? 1 : 1 - t.left / plan.sec
  }

  function toggleTimer() {
    const t = rt.current.timer
    if (!t) return
    unlockAudio()
    if (t.phase === 'running' || t.phase === 'countdown') {
      rt.current.pausedFrom = t.phase
      rt.current.timer = { ...t, phase: 'paused' }
    } else if (t.phase === 'paused') rt.current.timer = { ...t, phase: rt.current.pausedFrom }
    else rt.current.timer = startTimer(plan as TimePlan)
    rt.current.last = Date.now()
    setTick((n) => n + 1)
  }
  const timerPhase = r.timer?.phase
  const nextItem: RoutineItem | undefined = items[idx + 1]
  // Le mouvement est fini : « Ensuite » s'allume, c'est toi qui dis quand passer.
  const ready = plan.kind === 'reps' ? repsPosition(plan, r.elapsed).done : timerPhase === 'finished'

  return (
    <main class="seance" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onPointerDown={unlockAudio}>
      <Figure clip={ex.id} manual class="stage" view={{ interactive: true, lockTilt: true }} onStage={setStage} />
      <div class="scrim" />

      <div class="bars" aria-hidden="true">
        {items.map((_, i) => (
          <i key={i} class={i === idx ? 'current' : done.has(i) ? 'done' : ''} />
        ))}
      </div>
      <header class="head">
        <span>Articule · {VERSION_LABEL[version]}</span>
        <span class="r">
          <span>
            {idx + 1} / {N}
          </span>
          <button type="button" class="iconbtn" aria-label="Quitter la séance" onClick={() => finish(done)}>
            <IconClose />
          </button>
        </span>
      </header>

      {toast && (
        <p class="toast" role="status">
          {toast === 'Glisse pour tourner autour' && <IconOrbit />}
          {toast}
        </p>
      )}

      <div class="txt">
        <p class="src">{ex.source === 'formation' ? `Formation${ex.timecode ? ` · ${ex.timecode}` : ''}` : 'Complément'}</p>
        <h1>{ex.name}</h1>
        <p class="dose">
          <span>{doseText(item.dose)}</span>
          {item.variant !== 'normale' && <span class="chip">{item.variant === 'facile' ? 'Version facile' : 'Version difficile'}</span>}
          {item.priority && <span class="chip">Zone prioritaire</span>}
        </p>
        <div class="count" aria-live="polite">
          <b>{big}</b>
          <span>{small}</span>
        </div>
        {bar !== null && (
          <div class="tbar">
            <i style={{ width: `${Math.round(bar * 1000) / 10}%` }} />
          </div>
        )}
      </div>

      <div class="rail">
        <button type="button" class="rb" aria-pressed={done.has(idx)} onClick={() => markDone(idx, false)}>
          <span class="c">
            <IconCheck />
          </span>
          Fait
        </button>
        <button type="button" class="rb" onClick={() => setSheet(true)}>
          <span class="c">
            <IconFiche />
          </span>
          Fiche
        </button>
        {stage && (
          <button type="button" class="rb" onClick={() => setToast(VIEW_LABEL[stage.nextView()])}>
            <span class="c">
              <IconTourner />
            </span>
            Tourner
          </button>
        )}
        {plan.kind === 'time' && (
          <button type="button" class="rb" aria-pressed={timerPhase === 'paused'} onClick={toggleTimer}>
            <span class="c">
              <IconTimer />
            </span>
            {timerPhase === 'paused' ? 'Reprendre' : timerPhase === 'finished' ? 'Relancer' : 'Pause'}
          </button>
        )}
      </div>

      <button type="button" class="prev" aria-label="Mouvement précédent" disabled={idx === 0} onClick={() => goTo(idx - 1)}>
        <IconPrev />
      </button>
      <button type="button" class={ready ? 'next ready' : 'next'} onClick={next}>
        <span>Ensuite</span>
        <b>
          {nextItem ? nextItem.exercise.short ?? nextItem.exercise.name : 'Terminer'}
          <IconNext />
        </b>
      </button>

      {sheet && <Fiche item={item} onClose={() => setSheet(false)} />}

      {confirm && (
        <div class="sheet-back">
          <section class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="quit-title">
            <h2 id="quit-title">Quitter sans rien noter ?</h2>
            <p class="dim">Aucun mouvement n’est fait : rien ne sera enregistré.</p>
            <div class="actions">
              <button type="button" class="btn" onClick={() => setConfirm(false)}>
                Continuer
              </button>
              <button type="button" class="btn primary" onClick={() => navigate('#/')}>
                Quitter
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
