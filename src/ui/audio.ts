// Sons et écran allumé. Tout est facultatif : si le navigateur ne sait pas, on ne fait rien.
let ctx: AudioContext | null = null

// À appeler dans un geste de l'utilisateur (iOS l'exige).
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (Ctor) ctx = new Ctor()
    }
    wakeAudio()
  } catch {
    ctx = null
  }
}

// iOS met le son en pause (« suspended » ou « interrupted ») après un verrouillage ou un appel.
function wakeAudio(): void {
  if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {})
}

const FREQ = { debut: 880, '10s': 660, fin: 440 } as const

export function beep(kind: 'debut' | 'fin' | '10s'): void {
  if (!ctx) return
  try {
    wakeAudio()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = FREQ[kind]
    gain.gain.value = 0.2
    osc.connect(gain)
    gain.connect(ctx.destination)
    const t = ctx.currentTime
    osc.start(t)
    osc.stop(t + (kind === 'fin' ? 0.4 : 0.2))
  } catch {
    /* sans son */
  }
}

type WakeNav = Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }

export async function keepAwake(): Promise<() => void> {
  let lock: { release(): Promise<void> } | null = null
  let active = true
  const acquire = async () => {
    try {
      lock = (await (navigator as WakeNav).wakeLock?.request('screen')) ?? null
    } catch {
      lock = null
    }
  }
  const onVisible = () => {
    if (active && document.visibilityState === 'visible') void acquire()
  }
  document.addEventListener('visibilitychange', onVisible)
  await acquire()
  return () => {
    active = false
    document.removeEventListener('visibilitychange', onVisible)
    void lock?.release().catch(() => {})
  }
}
