import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOB_EXERCISES } from '../src/library/mobility'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'
import { mobLog } from './fixtures'

vi.mock('../src/ui/audio', () => ({
  unlockAudio: vi.fn(),
  beep: vi.fn(),
  keepAwake: vi.fn(async () => () => {}),
}))

const MON = '2026-12-07'
const store = () => memoryStore({ logs: [mobLog('a', '2026-12-06')] })

beforeEach(() => {
  location.hash = '#/seance/quotidienne'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const open = async (s = store()) => {
  render(<App store={s} today={MON} />)
  await screen.findByText('1 / 12')
  return s
}
const next = () => fireEvent.click(screen.getByRole('button', { name: /^Ensuite/ }))
const bars = () => [...document.querySelectorAll('.bars i')].map((b) => b.className)

describe('Séance', () => {
  it('un mouvement par écran : le premier, sa dose, la barre de progression', async () => {
    await open()
    expect(screen.getByRole('heading', { name: MOB_EXERCISES.cars_cou.name })).toBeTruthy()
    expect(screen.getByText('Articule · Quotidienne')).toBeTruthy()
    expect(screen.getByText('Formation · 10:32')).toBeTruthy()
    expect(screen.getByText('3 par sens')).toBeTruthy()
    expect(screen.getByText('1/3')).toBeTruthy()
    expect(bars()).toHaveLength(12)
    expect(bars()[0]).toBe('current')
    expect(document.querySelector('.nav')).toBeNull()
  })

  it('Fait → mouvement suivant, le premier compte comme fait', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Fait' }))
    expect(screen.getByText('2 / 12')).toBeTruthy()
    expect(screen.getByRole('heading', { name: MOB_EXERCISES.cars_omoplate.name })).toBeTruthy()
    expect(bars().slice(0, 2)).toEqual(['done', 'current'])
  })

  it('glisser vers le haut sans Fait → suivant, sans le marquer fait ; vers le bas → retour', async () => {
    await open()
    const root = document.querySelector('.seance')!
    fireEvent.touchStart(root, { touches: [{ clientX: 200, clientY: 600 }] })
    fireEvent.touchEnd(root, { changedTouches: [{ clientX: 205, clientY: 450 }] })
    expect(screen.getByText('2 / 12')).toBeTruthy()
    expect(bars()[0]).toBe('')
    fireEvent.touchStart(root, { touches: [{ clientX: 200, clientY: 300 }] })
    fireEvent.touchEnd(root, { changedTouches: [{ clientX: 200, clientY: 420 }] })
    expect(screen.getByText('1 / 12')).toBeTruthy()
  })

  it('pincer à deux doigts (zoom) ne change pas de mouvement', async () => {
    await open()
    const root = document.querySelector('.seance')!
    fireEvent.touchStart(root, { touches: [{ clientX: 200, clientY: 400 }] })
    fireEvent.touchStart(root, { touches: [{ clientX: 200, clientY: 400 }, { clientX: 220, clientY: 450 }] })
    fireEvent.touchEnd(root, { touches: [{ clientX: 220, clientY: 600 }], changedTouches: [{ clientX: 200, clientY: 250 }] })
    fireEvent.touchEnd(root, { touches: [], changedTouches: [{ clientX: 220, clientY: 600 }] })
    expect(screen.getByText('1 / 12')).toBeTruthy()
    // un vrai glissé à un doigt marche toujours ensuite
    fireEvent.touchStart(root, { touches: [{ clientX: 200, clientY: 600 }] })
    fireEvent.touchEnd(root, { touches: [], changedTouches: [{ clientX: 205, clientY: 450 }] })
    expect(screen.getByText('2 / 12')).toBeTruthy()
  })

  it('mouvement fini tout seul : on reste dessus jusqu’à Ensuite', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    await open()
    for (let s = 0; s < 4; s++)
      await act(async () => {
        vi.advanceTimersByTime(30000)
      })
    expect(document.querySelector('.count span')?.textContent).toBe('Fait')
    expect(screen.getByText('1 / 12')).toBeTruthy()
    expect(screen.getByRole('button', { name: /^Ensuite/ }).classList.contains('ready')).toBe(true)
    next()
    expect(screen.getByText('2 / 12')).toBeTruthy()
    expect(bars()[0]).toBe('done')
  })

  it('dernier mouvement tenu fini : pas d’écran de fin tant qu’on n’a pas touché Terminer', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    await open()
    for (let i = 0; i < 11; i++) next()
    for (let s = 0; s < 4; s++)
      await act(async () => {
        vi.advanceTimersByTime(30000)
      })
    expect(screen.getByText('12 / 12')).toBeTruthy()
    expect(location.hash).toBe('#/seance/quotidienne')
  })

  it('bouton retour : revient au mouvement d’avant, inactif sur le premier', async () => {
    await open()
    const back = () => screen.getByRole('button', { name: 'Mouvement précédent' }) as HTMLButtonElement
    expect(back().disabled).toBe(true)
    next()
    next()
    expect(screen.getByText('3 / 12')).toBeTruthy()
    fireEvent.click(back())
    expect(screen.getByText('2 / 12')).toBeTruthy()
    expect(back().disabled).toBe(false)
  })

  it('un mouvement tenu : compte à rebours de 3 s puis le minuteur tourne, pause possible', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    await open()
    for (let i = 0; i < 11; i++) next()
    expect(screen.getByText('12 / 12')).toBeTruthy()
    expect(screen.getByRole('heading', { name: MOB_EXERCISES.squat_profond_actif.name })).toBeTruthy()
    expect(screen.getByText('0:03')).toBeTruthy()
    await act(async () => {
      vi.advanceTimersByTime(3200)
    })
    expect(screen.getByText('0:45')).toBeTruthy()
    await act(async () => {
      vi.advanceTimersByTime(5000)
    })
    expect(screen.getByText('0:40')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    await act(async () => {
      vi.advanceTimersByTime(5000)
    })
    expect(screen.getByText('0:40')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Reprendre' })).toBeTruthy()
  })

  it('quitter après 2 mouvements faits → écran de fin avec 2 sur 12', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Fait' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fait' }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quitter la séance' }))
    })
    await waitFor(() => expect(location.hash).toBe('#/fin'))
    await screen.findByText(/2 sur 12/)
  })

  it('quitter sans rien faire → confirmation, retour à l’accueil, rien d’enregistré', async () => {
    const s = await open()
    fireEvent.click(screen.getByRole('button', { name: 'Quitter la séance' }))
    const dlg = screen.getByRole('alertdialog', { name: 'Quitter sans rien noter ?' })
    await act(async () => {
      fireEvent.click(within(dlg).getByRole('button', { name: 'Quitter' }))
    })
    expect(location.hash).toBe('#/')
    expect(await s.listLogs()).toHaveLength(1)
  })

  it('la fiche s’ouvre avec les étapes', async () => {
    await open()
    fireEvent.click(screen.getByRole('button', { name: 'Fiche' }))
    const sheet = screen.getByRole('dialog', { name: 'Fiche de l’exercice' })
    expect(within(sheet).getAllByRole('listitem').length).toBeGreaterThanOrEqual(MOB_EXERCISES.cars_cou.steps.length)
    expect(within(sheet).getByText(MOB_EXERCISES.cars_cou.steps[0])).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }))
    expect(screen.queryByRole('dialog', { name: 'Fiche de l’exercice' })).toBeNull()
  })
})
