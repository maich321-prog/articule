// Dates lisibles en français (sans dépendre de la langue du navigateur).
import { weekdayOf } from '../domain/dates'
import type { ISODate } from '../domain/types'

export const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']
export const DAY_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

const parts = (d: ISODate) => ({ day: Number(d.slice(8, 10)), month: Number(d.slice(5, 7)) - 1 })
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** « Dimanche 6 décembre » */
export function longDate(d: ISODate): string {
  const { day, month } = parts(d)
  return `${capitalize(DAY_NAMES[weekdayOf(d) - 1])} ${day} ${MONTHS[month]}`
}

/** « 6 déc. » */
export function shortDate(d: ISODate): string {
  const { day, month } = parts(d)
  return `${day} ${MONTHS_SHORT[month]}`
}

/** « 1 routine », « 3 routines » */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n > 1 ? many : one}`

const DAY_SHORT = ['Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.', 'Dim.']
/** « Sam. 5 déc. » */
export const dayDate = (d: ISODate) => `${DAY_SHORT[weekdayOf(d) - 1]} ${shortDate(d)}`
