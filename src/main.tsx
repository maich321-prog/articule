import { render } from 'preact'
import '@fontsource/figtree/latin-400.css'
import '@fontsource/figtree/latin-500.css'
import '@fontsource/figtree/latin-600.css'
import '@fontsource/figtree/latin-700.css'
import '@fontsource/figtree/latin-800.css'
import './ui/theme.css'
import { App } from './ui/App'

const root = document.getElementById('app')!

// Demande au navigateur de ne pas effacer les données de l'app (iOS les vide sinon après un temps sans usage).
navigator.storage?.persist?.().catch(() => {})

render(<App />, root)
