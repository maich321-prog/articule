import { describe, expect, it } from 'vitest'

// Fichiers lus directement (vitest tourne à la racine du dépôt).
const fsModule = 'node:fs'
const { readFileSync, existsSync, statSync } = (await import(/* @vite-ignore */ fsModule)) as {
  readFileSync: (p: string, enc: 'utf8') => string
  existsSync: (p: string) => boolean
  statSync: (p: string) => { size: number }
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

  it('les icônes existent et contiennent le logo (une icône vide, fond seul, pèse moins de 3 Ko)', () => {
    // Anciens noms gardés (avec le bon logo) : une page encore en cache sur l'iPhone les demande toujours.
    for (const f of ['favicon.svg', 'icon-192-v2.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon-v2.png', 'apple-touch-icon.png', 'icon-192.png']) {
      expect(existsSync(`public/${f}`), f).toBe(true)
      if (f.endsWith('.png')) expect(statSync(`public/${f}`).size, f).toBeGreaterThan(3000)
    }
  })

  it('l’iPhone et le manifeste pointent vers les nouvelles icônes (nom changé : l’iPhone gardait l’ancienne)', () => {
    expect(readFileSync('index.html', 'utf8')).toContain('href="/apple-touch-icon-v2.png"')
    const cfg = readFileSync('vite.config.ts', 'utf8')
    expect(cfg).toContain("'icon-192-v2.png'")
    expect(cfg).toContain("'apple-touch-icon-v2.png'")
  })

  it('couleurs Crépuscule dans le thème', () => {
    const css = readFileSync('src/ui/theme.css', 'utf8')
    for (const c of ['#353A80', '#1C1F4A', '#FF8C69', '#CFCDEB']) expect(css).toContain(c)
  })

  it('pas de zoom de la page (double tap ou pincement) : seul le bonhomme zoome', () => {
    expect(readFileSync('src/ui/theme.css', 'utf8')).toMatch(/html,\s*body\s*\{[^}]*touch-action:\s*manipulation/)
    expect(readFileSync('index.html', 'utf8')).toContain('maximum-scale=1')
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/gesturestart/)
    expect(readFileSync('src/three/stage.ts', 'utf8')).toMatch(/controls\.enableZoom = true/)
  })

  it('main.tsx demande un stockage persistant', () => {
    expect(readFileSync('src/main.tsx', 'utf8')).toMatch(/navigator\.storage\?\.persist\?\.\(\)/)
  })
})
