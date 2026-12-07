import { describe, expect, it, vi } from 'vitest'
import { reloadOnUpdate, safeToReload } from '../src/swUpdate'

class FakeSW extends EventTarget {
  controller: object | null = null
}

describe('mise à jour de l’app', () => {
  it('une nouvelle version prend la main → la page se recharge une fois', () => {
    const sw = new FakeSW()
    sw.controller = {}
    const reload = vi.fn()
    reloadOnUpdate(sw, reload, () => true)
    sw.dispatchEvent(new Event('controllerchange'))
    sw.dispatchEvent(new Event('controllerchange'))
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('pendant une séance ou un bilan → on ne recharge pas (rien ne se perd), la version arrive au prochain lancement', () => {
    const sw = new FakeSW()
    sw.controller = {}
    const reload = vi.fn()
    reloadOnUpdate(sw, reload, () => false)
    sw.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })

  it('écrans où recharger est sans risque : pas la séance, la fin, ni un bilan en cours', () => {
    expect(safeToReload('#/')).toBe(true)
    expect(safeToReload('#/suivi')).toBe(true)
    expect(safeToReload('#/bilan')).toBe(true)
    expect(safeToReload('#/seance/quotidienne')).toBe(false)
    expect(safeToReload('#/fin')).toBe(false)
    expect(safeToReload('#/bilan/test')).toBe(false)
  })

  it('première visite (pas encore de version installée) → pas de rechargement', () => {
    const sw = new FakeSW()
    const reload = vi.fn()
    reloadOnUpdate(sw, reload, () => true)
    sw.dispatchEvent(new Event('controllerchange'))
    expect(reload).not.toHaveBeenCalled()
  })
})
