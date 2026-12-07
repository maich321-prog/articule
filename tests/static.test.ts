import { describe, expect, it } from 'vitest'

// Fichiers lus directement (vitest tourne à la racine du dépôt).
const fsModule = 'node:fs'
const { readFileSync, existsSync } = (await import(/* @vite-ignore */ fsModule)) as {
  readFileSync: (p: string, enc: 'utf8') => string
  existsSync: (p: string) => boolean
}

describe('application installable', () => {
  it('manifeste : nom Articule, couleur #1C1F4A, base /articule/', () => {
    const cfg = readFileSync('vite.config.ts', 'utf8')
    expect(cfg).toContain("name: 'Articule'")
    expect(cfg).toContain("theme_color: '#1C1F4A'")
    expect(cfg).toContain("'/articule/'")
  })

  it('index.html en français, viewport iPhone', () => {
    const html = readFileSync('index.html', 'utf8')
    expect(html).toContain('lang="fr"')
    expect(html).toContain('viewport-fit=cover')
  })

  it('les icônes existent', () => {
    for (const f of ['favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png']) {
      expect(existsSync(`public/${f}`), f).toBe(true)
    }
  })

  it('couleurs Crépuscule dans le thème', () => {
    const css = readFileSync('src/ui/theme.css', 'utf8')
    for (const c of ['#353A80', '#1C1F4A', '#FF8C69', '#CFCDEB']) expect(css).toContain(c)
  })

  it('main.tsx demande un stockage persistant', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/navigator\.storage\?\.persist\?\.\(\)/)
  })
})
