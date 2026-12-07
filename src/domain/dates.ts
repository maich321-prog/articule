import type { ISODate, Weekday } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toLocalISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parse(d: ISODate): Date {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day, 12) // midi local : évite les soucis d'heure d'été
}

export function addDays(d: ISODate, n: number): ISODate {
  const date = parse(d)
  date.setDate(date.getDate() + n)
  return toLocalISO(date)
}

export function weekdayOf(d: ISODate): Weekday {
  const g = parse(d).getDay() // 0 = dimanche
  return (g === 0 ? 7 : g) as Weekday
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000)
}

/** Date affichée à l'utilisateur : jj/mm/aaaa. */
export function formatDateFR(d: ISODate): string {
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}
