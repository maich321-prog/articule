// Petites commandes partagées : échelle 1–5 et puces à choisir.
import type { ComponentChildren } from 'preact'

export function Scale<T extends number>({ label, values, value, onPick, ends }: { label: string; values: T[]; value: T | undefined; onPick: (v: T) => void; ends?: [string, string] }) {
  return (
    <>
      <div class="scale" role="group" aria-label={label}>
        {values.map((v) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
            {v}
          </button>
        ))}
      </div>
      {ends && (
        <div class="ends" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </>
  )
}

export function Chips<T extends string>({ label, options, isOn, onToggle }: { label: string; options: { value: T; label: ComponentChildren }[]; isOn: (v: T) => boolean; onToggle: (v: T) => void }) {
  return (
    <div class="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={isOn(o.value)} onClick={() => onToggle(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
