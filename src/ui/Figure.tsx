// Le bonhomme 3D d'un mouvement. Sans 3D (vieux téléphone, contexte perdu) : le nom du mouvement en grand.
import { useEffect, useRef, useState } from 'preact/hooks'
import { MOB_EXERCISES, MOB_TESTS } from '../library/mobility'
import type { S } from '../three/rig'
import { getStage, onStageChange, type MountOptions, type Stage } from '../three/stage'

export function clipName(clip: string): string {
  if (clip.startsWith('test:')) return MOB_TESTS.find((t) => `test:${t.id}` === clip)?.name ?? ''
  return MOB_EXERCISES[clip]?.name ?? ''
}

interface Props {
  clip: string
  side?: S
  /** Position donnée par l'écran (compteur de tours) ; sinon l'animation tourne seule. */
  progress?: number
  still?: boolean
  label?: string
  view?: MountOptions
  class?: string
  /** La séance pilote l'animation elle-même (compteur de tours). */
  manual?: boolean
  /** Pour le bouton Tourner de la séance. */
  onStage?: (s: Stage | null) => void
}

export function Figure({ clip, side = -1, progress, still, label, view, class: cls, manual, onStage }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<Stage | null>(() => getStage())

  useEffect(() => {
    const el = ref.current
    if (!stage || !el) return
    stage.mount(el, view)
    onStage?.(stage)
    return () => stage.unmount(el)
  }, [stage])

  useEffect(() => onStageChange(() => setStage(getStage())), [])

  useEffect(() => {
    if (!stage) onStage?.(null)
  }, [stage])

  useEffect(() => {
    if (!manual) stage?.play(clip, { side, progress, holdStill: still })
  }, [stage, clip, side, progress, still, manual])

  return (
    <div ref={ref} class={`figure ${cls ?? ''}`} role="img" aria-label={label ?? clipName(clip)}>
      {!stage && <p class="fallback">{clipName(clip)}</p>}
    </div>
  )
}
