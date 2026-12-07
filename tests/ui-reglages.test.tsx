import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'
import { BOXE_FILE, mobLog } from './fixtures'

const MON = '2026-12-07'

beforeEach(() => {
  location.hash = '#/reglages'
})
afterEach(cleanup)

const open = async (store = memoryStore({ logs: [mobLog('a', '2026-12-06')] })) => {
  render(<App store={store} today={MON} />)
  await screen.findByRole('heading', { name: 'Réglages' })
  return store
}
const importFile = async (text: string) => {
  const input = screen.getByLabelText('Importer un fichier') as HTMLInputElement
  await act(async () => {
    fireEvent.change(input, { target: { files: [new File([text], 'sauvegarde.json', { type: 'application/json' })] } })
  })
}

describe('Réglages', () => {
  it('le son du minuteur se coupe et reste coupé', async () => {
    const store = await open()
    const sw = screen.getByRole('switch', { name: 'Son du minuteur' })
    expect(sw.getAttribute('aria-checked')).toBe('true')
    await act(async () => {
      fireEvent.click(sw)
    })
    await waitFor(async () => expect((await store.getProfile()).sound).toBe(false))
    expect(screen.getByRole('switch', { name: 'Son du minuteur' }).getAttribute('aria-checked')).toBe('false')
  })

  it('jour de la version approfondie : samedi', async () => {
    const store = await open()
    const days = screen.getByRole('group', { name: 'Jour de la version approfondie' })
    expect(within(days).getByRole('button', { name: 'Dim' }).getAttribute('aria-pressed')).toBe('true')
    await act(async () => {
      fireEvent.click(within(days).getByRole('button', { name: 'Sam' }))
    })
    await waitFor(async () => expect((await store.getProfile()).deepDay).toBe(6))
  })

  it('changer de niveau à la main demande confirmation', async () => {
    const store = await open()
    fireEvent.click(within(screen.getByRole('group', { name: 'Niveau' })).getByRole('button', { name: '2' }))
    const dlg = screen.getByRole('alertdialog', { name: 'Passer au niveau 2 ?' })
    await act(async () => {
      fireEvent.click(within(dlg).getByRole('button', { name: 'Oui' }))
    })
    await waitFor(async () => expect(await store.getProfile()).toMatchObject({ mobLevel: 2, mobLevelSince: MON }))
  })

  it('importer la sauvegarde d’App boxe : message avec les nombres', async () => {
    const store = await open()
    await importFile(BOXE_FILE)
    await screen.findByText('2 routines et 1 bilan repris.')
    expect(await store.listLogs()).toHaveLength(3)
  })

  it('un fichier abîmé : message clair, rien ne change', async () => {
    const store = await open()
    await importFile('{pas du json')
    await screen.findByText("Ce fichier n'est pas une sauvegarde.")
    expect(await store.listLogs()).toHaveLength(1)
  })

  it('exporter crée un fichier articule-AAAA-MM-JJ.json', async () => {
    await open()
    const clicked: string[] = []
    const orig = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function () {
      clicked.push(this.download)
    }
    URL.createObjectURL = () => 'blob:x'
    URL.revokeObjectURL = () => {}
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Exporter' }))
    })
    await waitFor(() => expect(clicked).toEqual(['articule-2026-12-07.json']))
    HTMLAnchorElement.prototype.click = orig
    await screen.findByText('Sauvegarde téléchargée.')
  })
})
