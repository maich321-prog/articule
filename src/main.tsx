import { render } from 'preact'
import '@fontsource/figtree/latin-400.css'
import '@fontsource/figtree/latin-500.css'
import '@fontsource/figtree/latin-600.css'
import '@fontsource/figtree/latin-700.css'
import '@fontsource/figtree/latin-800.css'
import './ui/theme.css'
import { idbStore } from './storage/store'
import { App } from './ui/App'
import { LOAD_ERROR } from './ui/storeContext'
import { reloadOnUpdate, safeToReload } from './swUpdate'

const root = document.getElementById('app')!

// Demande au navigateur de ne pas effacer les données de l'app (iOS les vide sinon après un temps sans usage).
navigator.storage?.persist?.().catch(() => {})

// iPhone : la page entière ne zoome jamais au pincement (seul le bonhomme zoome, dans la séance).
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false })

if (navigator.serviceWorker) reloadOnUpdate(navigator.serviceWorker, () => location.reload(), () => safeToReload(location.hash))

idbStore()
  .then((store) => render(<App store={store} />, root))
  .catch(() => render(<p class="msg error screen" role="alert">{LOAD_ERROR}</p>, root))
