import { useEffect, useState } from 'react'
import { SPOTS, spotFromPlace } from '../data/spots'
import { compass, fetchConditions, waveLabel, windLabel } from '../services/weather'
import PlaceSearch from './PlaceSearch'
import useReveal from '../hooks/useReveal'

function Metric({ label, value, unit, hint, accent = false }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3.5 transition hover:border-foam/30 sm:p-4">
      <p className="text-[10px] tracking-widest text-white/40 uppercase sm:text-[11px]">{label}</p>
      <p className="mt-1.5 font-display text-xl font-semibold sm:text-2xl">
        {value ?? '—'}
        {unit && <span className="ml-1 text-xs font-normal text-white/45 sm:text-sm">{unit}</span>}
      </p>
      {hint && <p className={`mt-1 text-[11px] sm:text-xs ${accent ? 'text-foam' : 'text-white/40'}`}>{hint}</p>}
    </div>
  )
}

export default function Conditions({ embedded = false, onReport }) {
  const [spot, setSpot] = useState(() => {
    try {
      const raw = localStorage.getItem('zahlouk:selectedSpot')
      if (raw) {
        const s = JSON.parse(raw)
        if (s && s.lat != null && s.lon != null) return s
      }
    } catch {
      /* ignore */
    }
    return SPOTS[0]
  })
  const [spots, setSpots] = useState(SPOTS)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const ref = useReveal()

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchConditions(spot).then((d) => {
      if (!alive) return
      setData(d)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [spot])

  useEffect(() => {
    const onHash = () => {
      try {
        const raw = localStorage.getItem('zahlouk:selectedSpot')
        if (!raw) return
        const s = JSON.parse(raw)
        if (s && s.lat != null && s.lon != null) {
          setSpot(s)
          localStorage.removeItem('zahlouk:selectedSpot')
        }
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const pick = (place) => {
    const next = spotFromPlace(place)
    setSpots((list) => (list.some((s) => s.lat === next.lat && s.lon === next.lon) ? list : [next, ...list].slice(0, 12)))
    setSpot(next)
  }

  const live = data?.source === 'live'

  return (
    <section
      id="conditions"
      className={embedded ? 'relative' : 'relative py-16 sm:py-24'}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div ref={ref} className="reveal max-w-2xl">
          <p className="text-xs tracking-[0.2em] text-foam uppercase">Conditions en direct</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Les conditions du spot, <span className="text-gradient">en un seul écran</span>
          </h2>
          <p className="mt-3 text-sm text-white/60 sm:text-base">
            N'importe quel spot du monde : météo, vent et houle en temps réel. Cherche ta plage,
            l'app s'adapte à ses coordonnées — et les rapports de la communauté la complètent.
          </p>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-[300px_1fr] lg:gap-6">
          <aside className="glass rounded-2xl p-3">
            <PlaceSearch label="Chercher n'importe quel spot" onPick={pick} />
            <p className="mt-4 px-2 text-[11px] tracking-widest text-white/40 uppercase">
              Spots populaires
            </p>
            <ul className="mt-1 max-h-56 space-y-1 overflow-y-auto pr-1 lg:max-h-[380px]">
              {spots.map((s) => {
                const active = s.id === spot.id
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setSpot(s)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                        active ? 'bg-foam/12 ring-1 ring-foam/35' : 'hover:bg-white/5'
                      }`}
                    >
                      <span className="min-w-0">
                        <span
                          className={`block truncate text-sm font-medium ${active ? 'text-foam' : 'text-white/85'}`}
                        >
                          {s.name}
                        </span>
                        <span className="block truncate text-xs text-white/40">{s.city}</span>
                      </span>
                      <span className={`h-2 w-2 shrink-0 rounded-full ${active ? 'bg-foam' : 'bg-white/15'}`} />
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="px-2 pt-3 pb-1 text-[11px] leading-relaxed text-white/35">
              La marée n'est pas affichée faute de source fiable.
            </p>
          </aside>

          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-deep/80 via-abyss to-abyss p-4 sm:p-7">
            <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-aqua/15 blur-3xl" />

            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl font-semibold sm:text-2xl">{spot.name}</h3>
                  <span className="rounded-full border border-white/12 px-2 py-0.5 text-[11px] text-white/55">
                    {spot.level}
                  </span>
                </div>
                <p className="mt-1 text-xs text-white/45 sm:text-sm">
                  {spot.city} · {Number(spot.lat).toFixed(2)}°, {Number(spot.lon).toFixed(2)}°
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] sm:text-xs ${
                    live ? 'border-foam/35 bg-foam/10 text-foam' : 'border-sun/35 bg-sun/10 text-sun'
                  }`}
                >
                  <span className="relative flex h-1.5 w-1.5">
                    {live && <span className="absolute h-full w-full animate-ping rounded-full bg-foam" />}
                    <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-foam' : 'bg-sun'}`} />
                  </span>
                  {loading ? 'Chargement…' : live ? 'En direct' : 'Hors ligne'}
                </span>
                <div className="spin-slow hidden h-11 w-11 place-items-center rounded-full border border-white/10 sm:grid">
                  <span className="text-xl">{loading ? '🌊' : (data?.weather.icon ?? '🌊')}</span>
                </div>
              </div>
            </div>

            <p className="relative mt-4 text-sm text-white/70">
              {loading ? 'Récupération des conditions…' : data?.weather.label}
              {!loading && data?.air != null && (
                <span className="text-white/40"> · air {data.air.toFixed(0)} °C</span>
              )}
              {!loading && data?.seaTemp != null && (
                <span className="text-white/40"> · eau à {data.seaTemp.toFixed(1)} °C</span>
              )}
            </p>

            <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
              <Metric
                label="Vagues"
                value={data?.waves != null ? data.waves.toFixed(1) : null}
                unit="m"
                hint={waveLabel(data?.waves)}
                accent
              />
              <Metric
                label="Période"
                value={data?.period != null ? data.period.toFixed(0) : null}
                unit="s"
                hint={data?.period != null ? 'Houle régulière' : ''}
              />
              <Metric
                label="Direction houle"
                value={data?.waveDir != null ? compass(data.waveDir) : null}
                unit={data?.waveDir != null ? `${Math.round(data.waveDir)}°` : ''}
              />
              <Metric
                label="Air"
                value={data?.air != null ? data.air.toFixed(0) : null}
                unit="°C"
                hint={data?.humidity != null ? `${data.humidity} % humidité` : ''}
              />
              <Metric
                label="Vent"
                value={data?.wind != null ? data.wind.toFixed(0) : null}
                unit="kn"
                hint={windLabel(data?.wind)}
              />
              <div className="rounded-xl border border-white/8 bg-white/[0.03] p-3.5 sm:p-4">
                <p className="text-[10px] tracking-widest text-white/40 uppercase sm:text-[11px]">Direction vent</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span
                    className="wind-arrow text-xl text-foam sm:text-2xl"
                    style={{ transform: `rotate(${data?.windDir ?? 0}deg)` }}
                  >
                    ↑
                  </span>
                  <span className="font-display text-base font-semibold sm:text-lg">
                    {data?.windDir != null ? compass(data.windDir) : '—'}
                  </span>
                </div>
                {data?.gusts != null && (
                  <p className="mt-1 text-[11px] text-white/40">rafales {data.gusts.toFixed(0)} kn</p>
                )}
              </div>
            </div>

            {data?.daily?.length > 0 && (
              <div className="relative mt-4 rounded-xl border border-white/8 bg-white/[0.02] p-4">
                <p className="text-[11px] tracking-widest text-white/40 uppercase">Prévisions 7 jours</p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {data.daily.map((d) => (
                    <div
                      key={d.date}
                      className="shrink-0 rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2 text-center"
                    >
                      <p className="text-[10px] text-white/45">
                        {new Date(d.date + 'T00:00:00').toLocaleDateString('fr-FR', {
                          weekday: 'short',
                          day: '2-digit',
                        })}
                      </p>
                      <p className="mt-1 font-display text-sm font-semibold text-foam">
                        {d.waves != null ? `${d.waves.toFixed(1)} m` : '—'}
                      </p>
                      <p className="text-[10px] text-white/40">
                        {d.tMax != null ? `${Math.round(d.tMax)}°` : ''}
                        {d.tMin != null ? ` / ${Math.round(d.tMin)}°` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="relative mt-4 flex flex-col gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] tracking-widest text-white/40 uppercase">
                  Qualité de l'eau officielle
                </p>
                <p className="mt-1 text-xs text-white/65 sm:text-sm">
                  Non disponible — les signalements des surfeurs restent la référence terrain.
                </p>
              </div>
              {onReport ? (
                <button
                  type="button"
                  onClick={() => onReport(spot)}
                  className="shrink-0 rounded-full border border-foam/30 bg-foam/10 px-4 py-2 text-center text-xs font-medium text-foam transition hover:bg-foam/20"
                >
                  Signaler une pollution
                </button>
              ) : (
                <a
                  href="#session"
                  className="shrink-0 rounded-full border border-foam/30 bg-foam/10 px-4 py-2 text-center text-xs font-medium text-foam transition hover:bg-foam/20"
                >
                  Signaler une pollution
                </a>
              )}
            </div>

            {data && (
              <p className="relative mt-3 text-[11px] leading-relaxed text-white/30">
                Mis à jour {new Date(data.fetchedAt).toLocaleTimeString('fr-FR')} · rafraîchi
toutes les 10 minutes · houle indisponible pour certains points côtiers
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
