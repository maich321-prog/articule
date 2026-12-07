import { IconBilan, IconReglages, IconSuivi, IconToday } from './icons'

const TABS = [
  { href: '#/', label: 'Aujourd’hui', Icon: IconToday, match: (r: string) => r === '/' },
  { href: '#/suivi', label: 'Suivi', Icon: IconSuivi, match: (r: string) => r === '/suivi' },
  { href: '#/bilan', label: 'Bilan', Icon: IconBilan, match: (r: string) => r === '/bilan' },
  { href: '#/reglages', label: 'Réglages', Icon: IconReglages, match: (r: string) => r === '/reglages' },
]

export function Nav({ route }: { route: string }) {
  return (
    <nav class="nav" aria-label="Onglets">
      {TABS.map(({ href, label, Icon, match }) => (
        <a key={href} href={href} aria-current={match(route) ? 'page' : undefined}>
          <Icon />
          {label}
        </a>
      ))}
    </nav>
  )
}
