// Page de contrôle (dev seulement) : /clips.html?id=cars_epaule&s=1&p=0.3 (sans p : l'animation tourne).
import { CLIPS } from '../three/clips'
import type { S } from '../three/rig'
import { getStage } from '../three/stage'

const q = new URLSearchParams(location.search)
const id = q.get('id') ?? 'cars_epaule'
const side = (Number(q.get('s')) === 1 ? 1 : -1) as S
const p = q.has('p') ? Number(q.get('p')) : undefined
const stage = getStage()
document.getElementById('label')!.textContent = `${id} · côté ${side === 1 ? 'gauche' : 'droit'}${p !== undefined ? ` · p ${p}` : ''}`
if (stage) {
  stage.mount(document.getElementById('stage')!)
  stage.play(id, { side, progress: p })
  const v = q.get('v')
  if (v) for (let i = 0; i < Number(v); i++) stage.nextView()
}
if (!q.has('bare')) {
  document.getElementById('list')!.innerHTML = Object.keys(CLIPS)
    .map((k) => `<a href="?id=${encodeURIComponent(k)}&s=${side}">${k}</a>`)
    .join('')
}
