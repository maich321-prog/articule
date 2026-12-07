import { describe, expect, it, vi } from 'vitest'

describe('son du minuteur', () => {
  it('iPhone : après un verrouillage le son est « interrupted » → on le relance (tap et bip)', async () => {
    const made: FakeCtx[] = []
    class FakeCtx {
      state = 'running'
      currentTime = 0
      destination = {}
      resume = vi.fn(async () => {})
      createOscillator = () => ({ frequency: {}, connect: vi.fn(), start: vi.fn(), stop: vi.fn() })
      createGain = () => ({ gain: {}, connect: vi.fn() })
      constructor() {
        made.push(this)
      }
    }
    vi.stubGlobal('AudioContext', FakeCtx)
    const { unlockAudio, beep } = await import('../src/ui/audio')
    unlockAudio()
    const ctx = made[0]
    beep('debut')
    expect(ctx.resume).not.toHaveBeenCalled() // en marche : rien à relancer
    ctx.state = 'interrupted'
    unlockAudio()
    expect(ctx.resume).toHaveBeenCalledTimes(1)
    beep('fin')
    expect(ctx.resume).toHaveBeenCalledTimes(2)
    vi.unstubAllGlobals()
  })
})
