import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import useReveal from '../hooks/useReveal'

const PRODUCT_LABELS = {
  sunscreen: 'Crème solaire',
  perfume: 'Parfum / déodorant',
  moisturizer: 'Crème hydratante',
  makeup: 'Maquillage',
  fuel: 'Essence',
  cigarette: 'Cigarette',
  fertilizer: 'Engrais / pesticides',
  paint: 'Peintures',
  wax: 'Wax de surf',
  neoprene: 'Nettoyant néoprène',
  shampoo: 'Gel douche / shampoing',
  resin: 'Résine / réparation',
  packaging: 'Emballages / snacks',
  drinks: 'Canettes / bouteilles',
  other: 'Autre',
}

const POLLUTION_LABELS = {
  plastic: 'Déchets / plastique',
  chemical: 'Chimique',
  bacterial: 'Bactériologique',
  dangerous: 'Objet dangereux',
  other: 'Autre',
}

function Stat({ value, label, hint }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.03] p-4">
      <p className="font-display text-2xl font-semibold text-foam">{value}</p>
      <p className="mt-1 text-[11px] tracking-wide text-white/50 uppercase">{label}</p>
      {hint && <p className="mt-1 text-[11px] text-white/35">{hint}</p>}
    </div>
  )
}

export default function AdminPanel({ embedded = false }) {
  const { user, isAdmin } = useAuth()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)
  const ref = useReveal()

  const load = useCallback(async () => {
    if (!isAdmin) return
    try {
      setStats(await api.stats())
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [isAdmin])

  useEffect(() => {
    load()
    // Rafraîchit les statistiques dès qu'une session est envoyée.
    const onChange = () => load()
    window.addEventListener('zahlouk:sessions-changed', onChange)
    return () => window.removeEventListener('zahlouk:sessions-changed', onChange)
  }, [load])

  if (!isAdmin) return null

  const download = async () => {
    setExporting(true)
    try {
      const blob = await api.exportCsv()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'zahlouk-sessions.csv'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message)
    } finally {
      setExporting(false)
    }
  }

  const totals = stats?.totals
  const maxSpot = Math.max(1, ...(stats?.spots?.map((s) => s.total) ?? [1]))

  return (
    <section id="surfrider" className={embedded ? 'relative' : 'relative py-20'}>
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div ref={ref} className="reveal flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.2em] text-sun uppercase">Données & plaidoyer</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Les données qui appuient le plaidoyer
            </h2>
            <p className="mt-3 text-sm text-white/60 sm:text-base">
              Vue agrégée des rapports collectés, réservée au compte partenaire ({user.email}).
              Export CSV pour l'expertise et les dossiers européens.
            </p>
          </div>
          <button
            type="button"
            onClick={download}
            disabled={exporting}
            className="rounded-full border border-foam/40 bg-foam/10 px-4 py-2.5 text-xs font-semibold text-foam transition hover:bg-foam/20 disabled:opacity-60"
          >
            {exporting ? 'Export…' : '↓ Export CSV'}
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">
            {error}
          </p>
        )}

        {totals && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <Stat value={totals.sessions} label="Sessions" />
            <Stat value={totals.surfers} label="Surfeurs" />
            <Stat value={`${totals.totalHours} h`} label="Temps dans l'eau" />
            <Stat value={`${totals.avgDuration} min`} label="Durée moyenne" />
            <Stat
              value={totals.polluted}
              label="Pollutions vues"
              hint={totals.sessions ? `${Math.round((totals.polluted / totals.sessions) * 100)} % des sessions` : ''}
            />
          </div>
        )}

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
            <h3 className="font-display text-base font-semibold">Spots les plus pratiqués</h3>
            {stats?.spots?.length ? (
              <ul className="mt-4 space-y-3">
                {stats.spots.map((s) => (
                  <li key={`${s.spot}-${s.city}`}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-white/80">
                        {s.spot} <span className="text-white/35">· {s.city}</span>
                      </span>
                      <span className="shrink-0 text-xs text-white/45">
                        {s.total} · {s.avgDuration} min
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-foam to-aqua"
                        style={{ width: `${(s.total / maxSpot) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-white/40">Pas encore de session enregistrée.</p>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h3 className="font-display text-base font-semibold">Produits déclarés</h3>
              {stats?.products?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {stats.products.map((p) => (
                    <span
                      key={p.key}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/65"
                    >
                      {PRODUCT_LABELS[p.key] || p.key} · {p.total}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-white/40">Aucune donnée pour l'instant.</p>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <h3 className="font-display text-base font-semibold">Types de pollution signalés</h3>
              {stats?.pollution?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {stats.pollution.map((p) => (
                    <span
                      key={p.key}
                      className="rounded-full border border-coral/25 bg-coral/10 px-3 py-1 text-xs text-coral"
                    >
                      {POLLUTION_LABELS[p.key] || p.key} · {p.total}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-white/40">Aucune pollution signalée.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
