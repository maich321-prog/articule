import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MOB_TESTS } from '../src/library/mobility'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'

const MON = '2026-12-07'

beforeEach(() => {
  location.hash = '#/bilan'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

async function start(store = memoryStore()) {
  render(<App store={store} today={MON} />)
  const go = await screen.findByRole('button', { name: 'Commencer le bilan' })
  await act(async () => {
    fireEvent.click(go)
  })
  await screen.findByText('Bilan de mobilité · 1 / 9')
  return store
}
const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(label), { target: { value } })
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('Bilan', () => {
  it('sans bilan : invitation à le faire, la barre du bas disparaît pendant le bilan', async () => {
    render(<App store={memoryStore()} today={MON} />)
    await screen.findByText(/Pas encore de bilan/)
    expect(document.querySelector('.nav')).toBeTruthy()
    await act(async () => {
      click('Commencer le bilan')
    })
    await screen.findByText('Bilan de mobilité · 1 / 9')
    expect(location.hash).toBe('#/bilan/test')
    expect(document.querySelector('.nav')).toBeNull()
  })

  it('genou au mur 12 et 9 cm : le verdict parle de l’écart', async () => {
    await start()
    expect(screen.getByRole('heading', { name: 'Genou au mur' })).toBeTruthy()
    const next = screen.getByRole('button', { name: 'Test suivant' }) as HTMLButtonElement
    expect(next.disabled).toBe(true)
    type('Gauche (cm)', '12')
    type('Droite (cm)', '9')
    expect(next.disabled).toBe(false)
    expect(screen.getByText(/écart gauche\/droite de 3 cm/)).toBeTruthy()
  })

  it('deux saisies d’affilée (sans rendu entre les deux) gardent les deux côtés', async () => {
    await start()
    await act(async () => {
      type('Gauche (cm)', '12')
      type('Droite (cm)', '9')
    })
    expect((screen.getByLabelText('Gauche (cm)') as HTMLInputElement).value).toBe('12')
    expect(screen.getByText(/écart gauche\/droite de 3 cm/)).toBeTruthy()
  })

  it('quitter avec des résultats notés : confirmation avant de tout perdre', async () => {
    await start()
    type('Gauche (cm)', '12')
    click('Quitter le bilan')
    const dlg = screen.getByRole('alertdialog', { name: 'Quitter le bilan ?' })
    fireEvent.click(within(dlg).getByRole('button', { name: 'Continuer' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(location.hash).toBe('#/bilan/test')
    click('Quitter le bilan')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitter' }))
    expect(location.hash).toBe('#/bilan')
  })

  it('quitter sans rien noter : pas de confirmation', async () => {
    await start()
    click('Quitter le bilan')
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(location.hash).toBe('#/bilan')
  })

  it('passer un test : il n’est pas dans les résultats ; enregistrer écrit un bilan', async () => {
    const store = await start()
    type('Gauche (cm)', '12')
    type('Droite (cm)', '11,5')
    click('Test suivant')
    expect(screen.getByText('Bilan de mobilité · 2 / 9')).toBeTruthy()
    // squat : note de 0 à 2
    fireEvent.click(within(screen.getByRole('group', { name: 'Note' })).getByRole('button', { name: '2' }))
    click('Test suivant')
    for (let i = 3; i <= 9; i++) click('Passer')
    await screen.findByRole('heading', { name: 'Résultats du bilan' })
    expect(document.querySelectorAll('.summary li')).toHaveLength(2)
    await act(async () => {
      click('Enregistrer')
    })
    await waitFor(() => expect(location.hash).toBe('#/bilan'))
    const tests = await store.listTests()
    expect(tests).toHaveLength(1)
    expect(tests[0]).toMatchObject({ date: MON, results: { genou_mur: { g: 12, d: 11.5 }, squat: { v: 2 } } })
    expect(Object.keys(tests[0].results)).toHaveLength(2)
    await screen.findByText('Dernier bilan : aujourd’hui')
    expect(screen.getByText('G 12 cm · D 11,5 cm')).toBeTruthy()
  })

  it('zones travaillées en plus : la phrase commence par une majuscule', async () => {
    render(<App store={memoryStore({ tests: [{ id: 't', date: '2026-12-04', results: { equilibre: { g: 24, d: 12 } } }] })} today={MON} />)
    await screen.findByText('Ce que la routine travaille en plus')
    expect(screen.getByText(/une série de plus/).textContent).toMatch(/^Équilibre/)
  })

  it('équilibre : le chrono s’arrête seul à 30 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await start()
    for (let i = 1; i < MOB_TESTS.length; i++) click('Passer')
    expect(screen.getByRole('heading', { name: 'Équilibre yeux fermés' })).toBeTruthy()
    click('Lancer le chrono gauche')
    await act(async () => {
      vi.advanceTimersByTime(35000)
    })
    expect(screen.getByLabelText('Gauche (s)').textContent).toBe('30')
    expect(screen.getByRole('button', { name: 'Lancer le chrono gauche' })).toBeTruthy()
  })
})
