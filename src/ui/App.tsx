// Coque de l'app : routes par #, données lues une fois puis relues après chaque enregistrement.
import { useCallback, useEffect, useState } from 'preact/hooks'
import { toLocalISO } from '../domain/dates'
import type { ISODate, MobVersion } from '../domain/types'
import type { Store } from '../storage/store'
import { Bilan } from './Bilan'
import { Fin } from './Fin'
import { Nav } from './Nav'
import { currentRoute, showsNav } from './router'
import { Seance } from './Seance'
import { Suivi } from './Suivi'
import { AppContext, LOAD_ERROR, type AppData, type SeanceResult } from './storeContext'
import { Today } from './Today'

const VERSIONS: MobVersion[] = ['express', 'quotidienne', 'approfondie']

function Screen({ route }: { route: string }) {
  if (route === '/') return <Today />
  const m = route.match(/^\/seance\/(\w+)$/)
  if (m) return VERSIONS.includes(m[1] as MobVersion) ? <Seance key={m[1]} version={m[1] as MobVersion} /> : <Today />
  if (route === '/fin') return <Fin />
  if (route === '/suivi') return <Suivi />
  if (route === '/bilan' || route === '/bilan/test') return <Bilan running={route === '/bilan/test'} />
  const title = route.startsWith('/suivi') ? 'Suivi' : route.startsWith('/bilan') ? 'Bilan' : route.startsWith('/reglages') ? 'Réglages' : null
  if (!title) return <Today />
  return (
    <main class="screen">
      <h1>{title}</h1>
    </main>
  )
}

export function App({ store, today }: { store: Store; today?: ISODate }) {
  const [route, setRoute] = useState(currentRoute)
  const [clock, setClock] = useState(() => toLocalISO(new Date()))
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState('')
  const [seance, setSeance] = useState<SeanceResult | null>(null)
  const day = today ?? clock

  const refresh = useCallback(async () => {
    try {
      let profile = await store.getProfile()
      if (!profile.startDate) {
        profile = { ...profile, startDate: day }
        await store.saveProfile(profile)
      }
      const [logs, tests] = await Promise.all([store.listLogs(), store.listTests()])
      setData({ profile, logs, tests })
    } catch {
      setError(LOAD_ERROR)
    }
  }, [store, day])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    const onHash = () => {
      setRoute(currentRoute())
      window.scrollTo?.(0, 0)
    }
    // Le matin, l'app reste souvent ouverte depuis la veille : on relit la date au retour.
    const onVisible = () => {
      if (document.visibilityState === 'visible') setClock(toLocalISO(new Date()))
    }
    addEventListener('hashchange', onHash)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      removeEventListener('hashchange', onHash)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  if (error)
    return (
      <main class="screen">
        <p class="msg error" role="alert">
          {error}
        </p>
      </main>
    )
  if (!data) return <div class="loading">Articule</div>

  return (
    <AppContext.Provider value={{ ...data, store, today: day, refresh, seance, setSeance }}>
      <Screen route={route} />
      {showsNav(route) && <Nav route={route} />}
    </AppContext.Provider>
  )
}
