// Réglages : son, jour de la version approfondie, niveau, sauvegarde.
import { useState } from 'preact/hooks'
import { LEVEL_LABEL } from '../domain/mobilityPlan'
import type { MobLevel, Profile, Weekday } from '../domain/types'
import { FORMATION } from '../library/mobility'
import { Chips, Scale } from './controls'
import { capitalize, DAY_NAMES, plural } from './format'
import { SAVE_ERROR, useApp } from './storeContext'
import './reglages.css'

const DAYS: { value: string; label: string }[] = DAY_NAMES.map((d, i) => ({ value: String(i + 1), label: capitalize(d.slice(0, 3)) }))
const VERSION = '0.1.0'

export function Reglages() {
  const { store, today, profile, refresh } = useApp()
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [askLevel, setAskLevel] = useState<MobLevel | null>(null)
  const level = profile.mobLevel ?? 1

  async function update(patch: Partial<Profile>) {
    try {
      await store.saveProfile({ ...profile, ...patch })
      await refresh()
    } catch {
      setMsg({ text: SAVE_ERROR, error: true })
    }
  }

  async function doExport() {
    try {
      const name = `articule-${today}.json`
      const file = new File([await store.exportAll()], name, { type: 'application/json' })
      // iPhone : la feuille de partage (Enregistrer dans Fichiers, AirDrop…). Ailleurs : téléchargement.
      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] })
          return setMsg({ text: 'Sauvegarde partagée. Range le fichier en lieu sûr.' })
        } catch (err) {
          if ((err as { name?: string } | null)?.name === 'AbortError') return
        }
      }
      const url = URL.createObjectURL(file)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setMsg({ text: 'Sauvegarde téléchargée.' })
    } catch {
      setMsg({ text: 'Impossible de créer la sauvegarde. Réessaie.', error: true })
    }
  }

  async function doImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const r = await store.importText(await file.text())
    if (!r.ok) return setMsg({ text: r.error, error: true })
    await refresh()
    setMsg({ text: `${plural(r.logs, 'routine')} et ${plural(r.tests, 'bilan')} repris.` })
  }

  return (
    <main class="screen reglages">
      <h1>Réglages</h1>

      <section class="sec first">
        <h2>Minuteur</h2>
        <div class="row line">
          <span id="son">Son du minuteur</span>
          <button type="button" role="switch" class="switch" aria-checked={profile.sound} aria-labelledby="son" onClick={() => update({ sound: !profile.sound })}>
            <i />
          </button>
        </div>
        <p class="dim small">Un bip au départ, au changement de côté et à la fin.</p>
      </section>

      <section class="sec">
        <h2>Version approfondie</h2>
        <p class="dim small">Le jour où l’app te propose la routine longue.</p>
        <Chips label="Jour de la version approfondie" options={DAYS} isOn={(v) => Number(v) === profile.deepDay} onToggle={(v) => update({ deepDay: Number(v) as Weekday })} />
      </section>

      <section class="sec">
        <h2>Niveau</h2>
        <p class="dim small">
          Niveau {level} · {LEVEL_LABEL[level]}. L’app te propose de monter quand les critères du Suivi sont remplis ; tu peux aussi le changer ici.
        </p>
        <Scale label="Niveau" values={[1, 2, 3] as MobLevel[]} value={level} onPick={(v) => v !== level && setAskLevel(v)} />
      </section>

      <section class="sec">
        <h2>Sauvegarde</h2>
        <p class="dim small">Tes données restent sur ce téléphone. Exporte-les de temps en temps ; l’import reprend aussi un fichier d’App boxe, sans doublons.</p>
        <div class="actions">
          <button type="button" class="btn primary" onClick={doExport}>
            Exporter
          </button>
          <label class="btn">
            Importer un fichier
            <input class="sr-only" type="file" accept=".json,application/json" onChange={doImport} />
          </label>
        </div>
        {msg && (
          <p class={msg.error ? 'msg error' : 'msg'} role={msg.error ? 'alert' : 'status'}>
            {msg.text}
          </p>
        )}
      </section>

      <section class="sec">
        <h2>À propos</h2>
        <p class="dim small">
          Les rotations contrôlées viennent de la formation « {FORMATION.title} » de {FORMATION.author}. Les compléments sont marqués « Complément ». Articule {VERSION}.
        </p>
      </section>

      {askLevel && (
        <div class="sheet-back">
          <section class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="lvl-title">
            <h2 id="lvl-title">Passer au niveau {askLevel} ?</h2>
            <p class="dim">
              {LEVEL_LABEL[askLevel]}. {askLevel > level ? 'Les doses montent : garde le contrôle avant l’amplitude.' : 'Les doses redescendent.'}
            </p>
            <div class="actions">
              <button type="button" class="btn" onClick={() => setAskLevel(null)}>
                Non
              </button>
              <button
                type="button"
                class="btn primary"
                onClick={async () => {
                  setAskLevel(null)
                  await update({ mobLevel: askLevel, mobLevelSince: today })
                }}
              >
                Oui
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
