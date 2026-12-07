import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays } from '../src/domain/dates'
import type { Profile } from '../src/domain/types'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'
import { mobLog } from './fixtures'

vi.mock('../src/ui/audio', () => ({
  unlockAudio: vi.fn(),
  beep: vi.fn(),
  keepAwake: vi.fn(async () => () => {}),
}))

const MON = '2026-12-07'

beforeEach(() => {
  location.hash = '#/seance/quotidienne'
})
afterEach(cleanup)

/** Fait la séance : `n` mouvements faits, puis quitte si elle n'est pas finie. */
async function runSeance(store: ReturnType<typeof memoryStore>, n = 12) {
  render(<App store={store} today={MON} />)
  await screen.findByText('1 / 12')
  for (let i = 0; i < n; i++) {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Fait' }))
    })
  }
  if (n < 12) {
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quitter la séance' }))
    })
  }
  await screen.findByRole('button', { name: 'Enregistrer' })
}
const pick = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }))
const save = async () => {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
  })
}

describe('Fin de séance', () => {
  it('routine complète : raideur, contrôle, exercice difficile → une routine enregistrée', async () => {
    const store = memoryStore({ logs: [mobLog('a', '2026-12-06')] })
    await runSeance(store)
    expect(screen.getByRole('heading', { name: 'Routine faite' })).toBeTruthy()
    expect(screen.getByText(/Quotidienne · \d+ min · 12 sur 12/)).toBeTruthy()
    expect(document.querySelector('.streak')?.textContent).toBe('Matins d’affilée2 (record : 2)') // celui-ci compris
    const btn = screen.getByRole('button', { name: 'Enregistrer' }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    pick('Comment tu te sentais ?', '4')
    expect(btn.disabled).toBe(true)
    pick('Ton contrôle', '4')
    expect(btn.disabled).toBe(false)
    pick('Un exercice difficile ?', 'Épaule')
    await save()
    await waitFor(() => expect(location.hash).toBe('#/'))
    const logs = await store.listLogs()
    expect(logs).toHaveLength(2)
    const l = logs[1]
    expect(l).toMatchObject({ date: MON, origin: 'solo', templateCode: 'MOBQ', rpe: 2, pains: [] })
    expect(l.mob).toMatchObject({ version: 'quotidienne', level: 1, total: 12, ease: 4, control: 4, hard: ['cars_epaule'] })
    expect(l.mob!.done).toHaveLength(12)
  })

  it('douleur : Oui, genou, 5 sur 10', async () => {
    const store = memoryStore()
    await runSeance(store)
    pick('Comment tu te sentais ?', '3')
    pick('Ton contrôle', '3')
    pick('Une douleur ?', 'Oui, je précise')
    pick('Où ?', 'Genou')
    fireEvent.input(screen.getByLabelText(/Intensité/), { target: { value: '5' } })
    fireEvent.input(screen.getByPlaceholderText('Une sensation à noter (facultatif)'), { target: { value: 'genou droit qui tire' } })
    await save()
    const [l] = await store.listLogs()
    expect(l.pains).toEqual([{ zone: 'genou', score: 5 }])
    expect(l.mob!.note).toBe('genou droit qui tire')
  })

  it('routine arrêtée : le titre le dit', async () => {
    await runSeance(memoryStore(), 2)
    expect(screen.getByRole('heading', { name: 'Routine arrêtée' })).toBeTruthy()
    expect(screen.getByText(/2 sur 12/)).toBeTruthy()
  })

  it('la routine est déjà enregistrée en arrivant sur l’écran de fin (app fermée = rien de perdu), Enregistrer la complète', async () => {
    const store = memoryStore()
    await runSeance(store, 2)
    let logs = await store.listLogs()
    expect(logs).toHaveLength(1)
    expect(logs[0].mob).toMatchObject({ version: 'quotidienne', total: 12 })
    expect(logs[0].mob!.done).toHaveLength(2)
    expect(logs[0].mob!.ease).toBeUndefined()
    pick('Comment tu te sentais ?', '2')
    pick('Ton contrôle', '3')
    await save()
    logs = await store.listLogs()
    expect(logs).toHaveLength(1)
    expect(logs[0].mob).toMatchObject({ ease: 2, control: 3 })
  })

  it('deux appuis rapides sur Quitter : une seule routine enregistrée', async () => {
    const store = memoryStore()
    render(<App store={store} today={MON} />)
    await screen.findByText('1 / 12')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Fait' }))
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Quitter la séance' }))
      fireEvent.click(screen.getByRole('button', { name: 'Quitter la séance' }))
    })
    await screen.findByRole('button', { name: 'Enregistrer' })
    expect(await store.listLogs()).toHaveLength(1)
  })

  it('tous les critères remplis → proposition de passer au niveau 2', async () => {
    const since = addDays(MON, -20)
    const logs = Array.from({ length: 10 }, (_, i) => mobLog(`m${i}`, addDays(MON, -1 - i)))
    const profile: Profile = { deepDay: 7, sound: true, mobLevel: 1, mobLevelSince: since, startDate: since }
    const store = memoryStore({ profile, logs, tests: [{ id: 't', date: addDays(MON, -6), results: { squat: { v: 3 } } }] })
    await runSeance(store)
    pick('Comment tu te sentais ?', '4')
    pick('Ton contrôle', '5')
    await save()
    await screen.findByText('Tu peux passer au niveau 2')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Passer' }))
    })
    await waitFor(() => expect(location.hash).toBe('#/'))
    expect(await store.getProfile()).toMatchObject({ mobLevel: 2, mobLevelSince: MON })
  })
})
