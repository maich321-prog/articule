// Icônes en SVG (pas d'emoji). Traits arrondis, 24 × 24, couleur du texte.
import type { ComponentChildren } from 'preact'

const Svg = ({ children, w = 2 }: { children: ComponentChildren; w?: number }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {children}
  </svg>
)

export const IconToday = () => (
  <Svg>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
)

export const IconSuivi = () => (
  <Svg>
    <path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M21 16V5" />
  </Svg>
)

export const IconBilan = () => (
  <Svg>
    <rect x="5" y="4" width="14" height="17" rx="2" />
    <path d="M9 4V2h6v2M9 11h6M9 15h4" />
  </Svg>
)

export const IconReglages = () => (
  <Svg>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Svg>
)

export const IconClose = () => (
  <Svg w={2.2}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)

export const IconCheck = () => (
  <Svg w={2.6}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)

export const IconFiche = () => (
  <Svg>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M10 12h5M10 16h5" />
  </Svg>
)

export const IconTourner = () => (
  <Svg>
    <ellipse cx="12" cy="12" rx="9" ry="4" />
    <path d="M12 3v18" />
    <path d="M18.5 9.2l2.5-.7-.5 2.6" />
  </Svg>
)

export const IconTimer = () => (
  <Svg>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 9v4l2.5 2M9 2h6" />
  </Svg>
)

export const IconNext = () => (
  <Svg w={2.4}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
)

export const IconPrev = () => (
  <Svg w={2.4}>
    <path d="M15 6l-6 6 6 6" />
  </Svg>
)

export const IconOrbit = () => (
  <Svg>
    <path d="M21 12a9 9 0 1 1-3-6.7" />
    <path d="M21 4v5h-5" />
  </Svg>
)

export const IconOk = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l2.7 2.7L16 9.5" />
  </Svg>
)

export const IconTodo = () => (
  <Svg>
    <circle cx="12" cy="12" r="9" />
  </Svg>
)
