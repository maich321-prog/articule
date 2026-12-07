// Nouvelle version en ligne : la page se recharge seule pour l'utiliser (sinon l'iPhone garde l'ancienne),
// sauf pendant une séance ou un bilan : la nouvelle version arrive alors au prochain lancement.

interface SWContainer extends EventTarget {
  controller: object | null
}

export function safeToReload(hash: string): boolean {
  return !/^#\/(seance|fin|bilan\/test)/.test(hash)
}

export function reloadOnUpdate(sw: SWContainer, reload: () => void, canReload: () => boolean): void {
  const hadVersion = !!sw.controller // première visite : la prise en main n'est pas une mise à jour
  let done = false
  sw.addEventListener('controllerchange', () => {
    if (!hadVersion || done || !canReload()) return
    done = true
    reload()
  })
}
