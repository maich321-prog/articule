import { cleanup, render, screen } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { addDays } from '../src/domain/dates'
import type { SessionLog } from '../src/domain/types'
import { memoryStore } from '../src/storage/store'
import { App } from '../src/ui/App'
import { mobLog } from './fixtures'

const MON = '2026-12-07'

beforeEach(() => {
  location.hash = '#/suivi'
})
afterEach(cleanup)

describe('Suivi', () => {
  it('23 matins sur 28, grille calée sur les jours de la semaine', async () => {
    // 28 jours finissant aujourd'hui ; on saute 5 jours (dont avant-hier) → série de 2.
    const skip = new Set([2, 6, 11, 17, 25])
    const logs = Array.from({ length: 28 }, (_, i) => i)
      .filter((i) => !skip.has(i))
      .map((i) => mobLog(`m${i}`, addDays(MON, -i)))
    render(<App store={memoryStore({ logs })} today={MON} />)
    await screen.findByText('matins d’affilée · 23 sur 28')
    expect(document.querySelector('.big b')?.textContent).toBe('2')
    const cells = [...document.querySelectorAll('.grid i')]
    // 28 jours finissant un lundi : ils commencent un mardi → 1 case vide au début.
    expect(cells.filter((c) => c.classList.contains('empty'))).toHaveLength(1)
    expect(cells.filter((c) => c.classList.contains('done'))).toHaveLength(23)
    expect(document.querySelector('.grid i.today')).toBe(cells.at(-1))
  })

  it('niveau 1 : les 5 critères ; niveau 3 : plus de critères', async () => {
    render(<App store={memoryStore()} today={MON} />)
    await screen.findByText('Niveau 1 · Contrôle')
    expect(document.querySelectorAll('.crit li')).toHaveLength(5)
    expect(screen.getByText('vers Amplitude')).toBeTruthy()
    cleanup()
    render(<App store={memoryStore({ profile: { deepDay: 7, sound: true, mobLevel: 3 } })} today={MON} />)
    await screen.findByText('Niveau 3 · Force en fin d’amplitude')
    expect(document.querySelectorAll('.crit li')).toHaveLength(0)
    expect(screen.getByText('Niveau le plus haut')).toBeTruthy()
  })

  it('une routine partielle (3 sur 12) est listée « partielle » et ne compte pas', async () => {
    const partial: SessionLog = { ...mobLog('p', addDays(MON, -1)), mob: { version: 'quotidienne', level: 1, done: ['a', 'b', 'c'], total: 12, control: 3, note: 'raide au réveil' } }
    const full = mobLog('f', addDays(MON, -2))
    render(<App store={memoryStore({ logs: [partial, full] })} today={MON} />)
    await screen.findByText('matins d’affilée · 1 sur 28')
    const rows = [...document.querySelectorAll('.hist li')].map((li) => li.textContent)
    expect(rows).toHaveLength(2)
    expect(rows[0]).toContain('Dim. 6 déc. · Quotidienne')
    expect(rows[0]).toContain('partielle')
    expect(rows[0]).toContain('« raide au réveil »')
    expect(rows[1]).toContain('Sam. 5 déc. · Quotidienne')
    expect(rows[1]).toContain('14 min · contrôle 4')
  })

  it('zones prioritaires d’après le dernier bilan', async () => {
    render(<App store={memoryStore({ tests: [{ id: 't', date: addDays(MON, -3), results: { equilibre: { g: 24, d: 12 } } }] })} today={MON} />)
    await screen.findByText('À travailler en priorité')
    expect(screen.getAllByText(/Équilibre yeux fermés/).length).toBeGreaterThan(0)
    expect(document.querySelector('.zones b')?.textContent).toBe('Équilibre et contrôle') // majuscule en tête de ligne
  })
})
