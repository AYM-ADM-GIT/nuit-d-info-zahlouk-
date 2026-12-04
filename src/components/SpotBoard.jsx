import { useCallback, useEffect, useMemo, useState } from 'react'
import { SPOTS } from '../data/spots'
import { api } from '../lib/api'
import { setSpotTarget } from '../lib/spotTarget'
import Stars from './Stars'
import { formatDuration, formatReportDate } from './ReportForm'

const POLLUTION_LABELS = {
  plastic: 'Déchets / plastique',
  chemical: 'Chimique',
  bacterial: 'Bactériologique',
  dangerous: 'Objet dangereux',
  other: 'Autre',
}

const averageOf = (reports) => {
  const rated = reports.filter((r) => r.rating)
  if (!rated.length) return null
  return Math.round((rated.reduce((sum, r) => sum + r.rating, 0) / rated.length) * 10) / 10
}

export default function SpotBoard({ onReport }) {
  const [aggregates, setAggregates] = useState([])
  const [selected, setSelected] = useState(null)
  const [reports, setReports] = useState([])
  const [loadingReports, setLoadingReports] = useState(false)
  const [error, setError] = useState('')

  const loadAggregates = useCallback(async () => {
    try {
      const data = await api.spotStats()
      setAggregates(data.spots || [])
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    loadAggregates()
    const onChange = () => loadAggregates()
    window.addEventListener('zahlouk:sessions-changed', onChange)
    return () => window.removeEventListener('zahlouk:sessions-changed', onChange)
  }, [loadAggregates])

  // Fusion : spots de départ + spots créés par la communauté (via rapports).
  const spots = useMemo(() => {
    const byName = new Map()
    SPOTS.forEach((s) => byName.set(s.name, { ...s, reports: 0, avgRating: null, polluted: 0 }))
    aggregates.forEach((a) => {
      const base = byName.get(a.name)
      byName.set(a.name, {
        id: base?.id || `api-${a.name}`,
        name: a.name,
        city: a.city || base?.city || '',
        lat: a.lat ?? base?.lat ?? null,
        lon: a.lon ?? base?.lon ?? null,
        level: base?.level || 'Communauté',
        type: base?.type || 'Spot',
        reports: a.reports,
        avgRating: a.avgRating,
        polluted: a.polluted,
        lastDate: a.lastDate,
      })
    })
    return [...byName.values()].sort(
      (a, b) => b.reports - a.reports || a.name.localeCompare(b.name, 'fr'),
    )
  }, [aggregates])

  const open = async (spot) => {
    setSelected(spot)
    setReports([])
    setLoadingReports(Boolean(spot.reports))
    if (!spot.reports) return
    try {
      const data = await api.spotReports(spot.name)
      setReports(data.reports || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingReports(false)
    }
  }

  const write = (spot) => {
    setSpotTarget({
      id: spot.id.replace(/^api-/, ''),
      name: spot.name,
      city: spot.city,
      lat: spot.lat,
      lon: spot.lon,
    })
    onReport?.()
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.2em] text-foam uppercase">Communauté</p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Spots & <span className="text-gradient">rapports des surfeurs</span>
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Ouvre un spot pour lire ce que les autres y ont vu — pollution, fréquentation, note de
            l'expérience — et publie ton propre rapport.
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {spots.map((spot) => {
          const active = selected?.name === spot.name
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => open(spot)}
              className={`lift relative overflow-hidden rounded-2xl border p-4 text-left transition sm:p-5 ${
                active ? 'border-foam/45 bg-foam/[0.07]' : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-semibold">{spot.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-white/45">{spot.city}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/50">
                  {spot.level}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <Stars value={Math.round(spot.avgRating || 0)} size="text-xs" />
                <span className="text-[11px] text-white/45">
                  {spot.avgRating ? `${spot.avgRating}/5` : 'pas encore noté'}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/8 pt-3 text-[11px] text-white/40">
                <span className="rounded-full bg-foam/10 px-2 py-0.5 text-foam">
                  {spot.reports} rapport{spot.reports > 1 ? 's' : ''}
                </span>
                {spot.polluted > 0 && (
                  <span className="rounded-full bg-coral/12 px-2 py-0.5 text-coral">
                    {spot.polluted} pollution{spot.polluted > 1 ? 's' : ''}
                  </span>
                )}
                {spot.lastDate && <span>dernier le {formatReportDate(spot.lastDate)}</span>}
              </div>
            </button>
          )
        })}
      </div>

      {selected && (
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-widest text-white/40 uppercase">Fiche du spot</p>
              <h3 className="mt-1 font-display text-xl font-semibold">{selected.name}</h3>
              <p className="mt-0.5 text-xs text-white/45">
                {selected.city}
                {selected.lat != null && selected.lon != null
                  ? ` · ${Number(selected.lat).toFixed(2)}°, ${Number(selected.lon).toFixed(2)}°`
                  : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href="#conditions"
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70 transition hover:border-foam/40 hover:text-foam"
              >
                Voir les conditions
              </a>
              <button
                type="button"
                onClick={() => write(selected)}
                className="rounded-full bg-foam px-4 py-2 text-xs font-semibold text-abyss transition hover:bg-foam/90"
              >
                + Écrire un rapport
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <p className="text-[10px] tracking-widest text-white/40 uppercase">Rapports</p>
              <p className="mt-1 font-display text-lg font-semibold">{selected.reports}</p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <p className="text-[10px] tracking-widest text-white/40 uppercase">Note moyenne</p>
              <p className="mt-1 font-display text-lg font-semibold">
                {averageOf(reports) ?? selected.avgRating ?? '—'}
                <span className="ml-1 text-xs font-normal text-white/40">/5</span>
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <p className="text-[10px] tracking-widest text-white/40 uppercase">Pollutions vues</p>
              <p className="mt-1 font-display text-lg font-semibold text-coral">
                {selected.polluted}
              </p>
            </div>
            <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <p className="text-[10px] tracking-widest text-white/40 uppercase">Dernier rapport</p>
              <p className="mt-1 font-display text-sm font-semibold">
                {selected.lastDate ? formatReportDate(selected.lastDate) : '—'}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <h4 className="font-display text-sm font-semibold text-white/90">
              Ce que la communauté y a vu
            </h4>
            {loadingReports ? (
              <p className="mt-2 text-sm text-white/40">Chargement des rapports…</p>
            ) : reports.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-white/10 p-4 text-sm text-white/40">
                Aucun rapport encore. Sois le premier à décrire ce spot.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {reports.map((r) => (
                  <li key={r.id} className="rounded-xl border border-white/8 bg-white/[0.03] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium text-white/85">{r.waterman}</p>
                      <div className="flex items-center gap-2">
                        {r.rating ? <Stars value={r.rating} size="text-xs" /> : null}
                        <span className="text-[11px] text-white/40">
                          {formatReportDate(r.date)} · {r.startTime}
                          {r.endTime ? ` → ${r.endTime}` : ''} ·{' '}
                          {formatDuration(r.durationMinutes)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-white/45">
                      {r.swimmers} baigneur(s) · {r.waterUsers} pratiquant(s)
                      {r.trashCollected ? ` · ${r.trashCollected} déchet(s) ramassé(s)` : ''}
                    </p>
                    {r.pollutionVisible && (
                      <div className="mt-2 rounded-lg border border-coral/25 bg-coral/[0.07] px-3 py-2">
                        <p className="text-[11px] font-medium text-coral">
                          Pollution observée
                          {r.pollutionTypes?.length
                            ? ` · ${r.pollutionTypes.map((t) => POLLUTION_LABELS[t] || t).join(', ')}`
                            : ''}
                        </p>
                        {r.pollutionNotes && (
                          <p className="mt-1 text-xs text-white/55">{r.pollutionNotes}</p>
                        )}
                      </div>
                    )}
                    {r.notes && <p className="mt-2 text-xs text-white/55">{r.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
