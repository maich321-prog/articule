import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MOB_EXERCISES } from '../src/library/mobility'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'
import { BOXE_FILE, mobLog } from './fixtures'

const SUN = '2026-12-06' // dimanche : jour de la version approfondie par défaut

beforeEach(() => {
  location.hash = '#/'
})
afterEach(cleanup)

const durationText = () => screen.getByText(/min · \d+ mouvements/).textContent

describe('Aujourd’hui', () => {
  it('dimanche : version approfondie conseillée, bouton Commencer vers la séance', async () => {
    render(<App store={memoryStore({ logs: [mobLog('a', '2026-12-05')] })} today={SUN} />)
    await screen.findByRole('heading', { name: 'Approfondie' })
    expect(screen.getByText('Dimanche 6 décembre')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Approfondie/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('link', { name: 'Commencer' }).getAttribute('href')).toBe('#/seance/approfondie')
    expect(screen.getByText('Conseillée ce matin : jour de la version approfondie.')).toBeTruthy()
  })

  it('choisir Express change la durée et le lien, pour ce matin seulement', async () => {
    render(<App store={memoryStore({ logs: [mobLog('a', '2026-12-05')] })} today={SUN} />)
    await screen.findByRole('heading', { name: 'Approfondie' })
    const before = durationText()
    fireEvent.click(screen.getByRole('button', { name: /Express/ }))
    expect(screen.getByRole('heading', { name: 'Express' })).toBeTruthy()
    expect(durationText()).not.toBe(before)
    expect(screen.getByRole('link', { name: 'Commencer' }).getAttribute('href')).toBe('#/seance/express')
  })

  it('3 matins de suite → « 3 matins d’affilée », semaine marquée', async () => {
    const logs = ['2026-12-03', '2026-12-04', '2026-12-05'].map((d, i) => mobLog(`m${i}`, d))
    render(<App store={memoryStore({ logs })} today={SUN} />)
    await screen.findByText('3 matins d’affilée')
    expect(document.querySelectorAll('.days .done')).toHaveLength(3)
    expect(document.querySelector('.days .today')?.textContent).toBe('D')
    expect(screen.getByText('Niveau 1 · Contrôle')).toBeTruthy()
    expect(screen.getByText('Bilan à faire')).toBeTruthy()
  })

  it('premier lancement : la carte de reprise d’App boxe, puis l’import la fait disparaître', async () => {
    const store = memoryStore()
    render(<App store={store} today={SUN} />)
    await screen.findByText('Reprendre ton historique d’App boxe')
    const input = screen.getByLabelText('Importer le fichier') as HTMLInputElement
    const file = new File([BOXE_FILE], 'app-boxe.json', { type: 'application/json' })
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } })
    })
    await waitFor(() => expect(screen.queryByText('Reprendre ton historique d’App boxe')).toBeNull())
    await screen.findByText('2 matins d’affilée')
    expect(screen.getByText('Niveau 2 · Amplitude')).toBeTruthy()
    expect((await store.getProfile()).importedFromBoxe).toBe(true)
  })

  it('« Plus tard » cache la carte pour de bon', async () => {
    const store = memoryStore()
    render(<App store={store} today={SUN} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Plus tard' }))
    await waitFor(() => expect(screen.queryByText('Reprendre ton historique d’App boxe')).toBeNull())
    expect((await store.getProfile()).importDismissed).toBe(true)
  })

  it('sans 3D : pas de plantage, le nom du mouvement remplace le bonhomme', async () => {
    render(<App store={memoryStore()} today={SUN} />)
    await screen.findByRole('heading', { name: 'Approfondie' })
    expect(document.querySelector('.figure .fallback')?.textContent).toBe(MOB_EXERCISES.cars_epaule.name)
  })

  it('la barre du bas mène aux 4 onglets', async () => {
    render(<App store={memoryStore()} today={SUN} />)
    await screen.findByRole('heading', { name: 'Approfondie' })
    expect(screen.getByRole('link', { name: 'Aujourd’hui' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Suivi' }).getAttribute('href')).toBe('#/suivi')
    expect(screen.getByRole('link', { name: 'Bilan' }).getAttribute('href')).toBe('#/bilan')
    expect(screen.getByRole('link', { name: 'Réglages' }).getAttribute('href')).toBe('#/reglages')
  })
})
