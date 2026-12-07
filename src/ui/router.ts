// Routes par # : #/, #/seance/<version>, #/fin, #/suivi, #/bilan, #/bilan/<étape>, #/reglages.
export const navigate = (path: string) => {
  location.hash = path
}

export const currentRoute = () => location.hash.replace(/^#/, '') || '/'

/** Pas de barre du bas pendant la séance, sur l'écran de fin et pendant un bilan. */
export const showsNav = (route: string) => !route.startsWith('/seance') && route !== '/fin' && !route.startsWith('/bilan/')
