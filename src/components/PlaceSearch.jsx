import { useEffect, useRef, useState } from 'react'
import { searchPlaces } from '../services/weather'

// Recherche libre n'importe quel spot du monde (Open-Meteo Geocoding).
export default function PlaceSearch({ onPick, label = 'Chercher un spot dans le monde', compact = false }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [state, setState] = useState('idle') // idle | loading | error
  const timer = useRef(null)

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([])
      setState('idle')
      return
    }
    setState('loading')
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      try {
        const places = await searchPlaces(query)
        setResults(places)
        setState('idle')
      } catch {
        setResults([])
        setState('error')
      }
    }, 350)
    return () => clearTimeout(timer.current)
  }, [query])

  return (
    <div className="relative">
      <label className="block">
        <span className={`${compact ? 'sr-only' : 'text-[11px] tracking-widest text-white/40 uppercase'}`}>
          {label}
        </span>
        <div className="relative mt-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-white/35">
            ⌕
          </span>
          <input
            className="field pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Biarritz, Ericeira, Bali, Kélibia…"
            autoComplete="off"
          />
        </div>
      </label>

      {state === 'error' && (
        <p className="mt-2 text-xs text-sun">Recherche indisponible (réseau).</p>
      )}

      {results.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-2 max-h-64 overflow-y-auto rounded-xl border border-white/10 bg-deep p-1 shadow-2xl">
          {results.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(place)
                  setQuery('')
                  setResults([])
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition hover:bg-white/5"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm text-white/90">{place.name}</span>
                  <span className="block truncate text-xs text-white/40">{place.city}</span>
                </span>
                <span className="shrink-0 text-[11px] text-white/30">
                  {place.lat.toFixed(1)}, {place.lon.toFixed(1)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
