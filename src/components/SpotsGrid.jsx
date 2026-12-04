import { useEffect, useState } from 'react'
import { SPOTS } from '../data/spots'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import Stars from './Stars'
import useReveal from '../hooks/useReveal'

export default function SpotsGrid() {
  const { user, openAuth } = useAuth()
  const [aggregates, setAggregates] = useState([])
  const ref = useReveal()

  useEffect(() => {
    let alive = true
    api
      .spotStats()
      .then((data) => {
        if (alive) setAggregates(data.spots || [])
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const preview = SPOTS.slice(0, 4).map((s) => {
    const stats = aggregates.find((a) => a.name === s.name)
    return {
      ...s,
      reports: stats?.reports || 0,
      avgRating: stats?.avgRating || null,
    }
  })

  return (
    <section id="spots" className="relative py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div ref={ref} className="reveal flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.2em] text-aqua uppercase">Spots</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Une app, tous les océans
            </h2>
            <p className="mt-3 text-sm text-white/60 sm:text-base">
              Pas de liste fermée : cherche n'importe quelle plage du monde. Voici un aperçu — crée
              ton compte pour explorer tous les spots, leurs conditions et les rapports de la
              communauté.
            </p>
          </div>
          <button
            type="button"
            onClick={() => (user ? (window.location.hash = '#spots') : openAuth('register'))}
            className="rounded-full border border-white/12 bg-white/5 px-4 py-2 text-xs text-white/55 transition hover:border-foam/40 hover:text-foam"
          >
            {user ? 'Tous les spots →' : 'Créer un compte pour tout voir →'}
          </button>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {preview.map((s, i) => (
            <article
              key={s.id}
              className="lift group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              style={{ transitionDelay: `${i * 30}ms` }}
            >
              <div className="pointer-events-none absolute -right-10 -bottom-14 h-32 w-32 rounded-full bg-foam/10 blur-2xl transition group-hover:bg-foam/20" />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-lg font-semibold">{s.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-white/45">{s.city}</p>
                </div>
                <span className="shrink-0 text-[10px] text-white/30">
                  {s.lat.toFixed(1)}, {s.lon.toFixed(1)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <Stars value={Math.round(s.avgRating || 0)} size="text-xs" />
                <span className="text-[11px] text-white/40">
                  {s.avgRating ? `${s.avgRating}/5` : 'pas encore noté'}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-3 text-[11px] text-white/40">
                <span>
                  {s.reports
                    ? `${s.reports} rapport${s.reports > 1 ? 's' : ''}`
                    : s.type}
                </span>
                <button
                  type="button"
                  onClick={() => (user ? (window.location.hash = '#spots') : openAuth('login'))}
                  className="text-foam/80 transition hover:text-foam"
                >
                  {user ? 'Rapports →' : 'Voir →'}
                </button>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-4 text-[11px] text-white/30">
          Aperçu de 4 spots — il en existe bien d'autres, partout dans le monde.
        </p>
      </div>
    </section>
  )
}
