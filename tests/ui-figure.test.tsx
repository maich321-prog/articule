import { act, cleanup, render, screen } from '@testing-library/preact'
import { afterEach, describe, expect, it, vi } from 'vitest'

// Une scène 3D factice qu'on peut « perdre » puis « retrouver », comme iOS après un verrouillage.
const h = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const fake = { mount: vi.fn(), unmount: vi.fn(), play: vi.fn(), }
  return { listeners, fake, lost: false }
})
vi.mock('../src/three/stage', () => ({
  getStage: () => (h.lost ? null : h.fake),
  onStageChange: (cb: () => void) => {
    h.listeners.add(cb)
    return () => h.listeners.delete(cb)
  },
}))
const emit = (lost: boolean) => {
  h.lost = lost
  for (const cb of h.listeners) cb()
}

import { Figure } from '../src/ui/Figure'

afterEach(cleanup)

describe('Figure', () => {
  it('contexte 3D perdu puis retrouvé : le nom en attendant, puis le bonhomme revient', async () => {
    render(<Figure clip="cars_cou" />)
    expect(h.fake.mount).toHaveBeenCalledTimes(1)
    expect(document.querySelector('.fallback')).toBeNull()
    await act(async () => emit(true))
    expect(screen.getByText('Rotations contrôlées du cou')).toBeTruthy()
    await act(async () => emit(false))
    expect(h.fake.mount).toHaveBeenCalledTimes(2)
    expect(document.querySelector('.fallback')).toBeNull()
  })
})
