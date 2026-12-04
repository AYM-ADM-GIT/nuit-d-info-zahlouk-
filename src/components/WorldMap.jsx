import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { SURF_SPOTS, SURF_COUNTRIES } from '../data/surfSpots'
import Stars from './Stars'

const FAV_KEY = 'zahlouk:favorites'

const readFavorites = () => {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
  } catch {
    return []
  }
}

const writeFavorites = (ids) => {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(ids))
  } catch {
    /* ignore */
  }
}

const levelColor = (level) => {
  if (level === 'Débutant') return '#2ee6c5'
  if (level === 'Intermédiaire') return '#38bdf8'
  return '#ff6b6b'
}

const makeIcon = (level) =>
  L.divIcon({
    className: 'surf-marker',
    html: `<span style="display:block;width:14px;height:14px;border-radius:9999px;background:${levelColor(
      level,
    )};border:2px solid #041018;box-shadow:0 0 0 2px ${levelColor(level)}55;"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })

export default function WorldMap({ embedded = false, onReport, onSelectSpot, height = 520 }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [viewMode, setViewMode] = useState('map') // 'map' | 'list'
  const [query, setQuery] = useState('')
  const [country, setCountry] = useState('all')
  const [level, setLevel] = useState('all')
  const [selected, setSelected] = useState(null)
  const [favorites, setFavorites] = useState(readFavorites)
  const [locating, setLocating] = useState(false)
  const [locateError, setLocateError] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SURF_SPOTS.filter((s) => {
      if (country !== 'all' && s.country !== country) return false
      if (level !== 'all' && s.level !== level) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        (s.region || '').toLowerCase().includes(q)
      )
    })
  }, [query, country, level])

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [20, 0],
      zoom: 2,
      minZoom: 2,
      worldCopyJump: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Update markers when filtered changes
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []
    filtered.forEach((spot) => {
      const marker = L.marker([spot.lat, spot.lon], { icon: makeIcon(spot.level) })
        .addTo(map)
        .on('click', () => {
          setSelected(spot)
          onSelectSpot?.(spot)
        })
      marker.bindPopup(
        `<div style="min-width:180px"><strong>${spot.name}</strong><br/><span style="font-size:11px;color:#555">${spot.city}, ${spot.country}</span><br/><span style="font-size:11px">Niveau : ${spot.level}</span></div>`,
      )
      markersRef.current.push(marker)
    })
  }, [filtered, onSelectSpot])

  const flyToSpot = (spot) => {
    const map = mapRef.current
    if (map) map.flyTo([spot.lat, spot.lon], 11, { duration: 1.2 })
    setSelected(spot)
    onSelectSpot?.(spot)
  }

  const locateUser = () => {
    if (!navigator.geolocation) {
      setLocateError('Géolocalisation non supportée par ce navigateur.')
      return
    }
    setLocating(true)
    setLocateError('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        const map = mapRef.current
        if (map) map.flyTo([latitude, longitude], 9, { duration: 1.2 })
        setLocating(false)
      },
      () => {
        setLocateError('Permission refusée ou position indisponible.')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const toggleFavorite = (id) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      writeFavorites(next)
      window.dispatchEvent(new Event('zahlouk:favorites-changed'))
      return next
    })
  }

  const viewForecast = (spot) => {
    // store selected spot for Conditions page
    try {
      localStorage.setItem('zahlouk:selectedSpot', JSON.stringify(spot))
    } catch {
      /* ignore */
    }
    window.location.hash = '#conditions'
    onReport?.(spot)
  }

  return (
    <div className={embedded ? 'relative' : 'relative py-8 sm:py-12'}>
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        {!embedded && (
          <div className="mb-6">
            <p className="text-xs tracking-[0.2em] text-aqua uppercase">Carte mondiale</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Explore les spots <span className="text-gradient">sur la carte</span>
            </h2>
            <p className="mt-2 text-sm text-white/60 sm:text-base">
              Spots réels, coordonnées vérifiées, partout dans le monde. Clique sur un marker pour les
              détails.
            </p>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
          <div className="relative min-w-[200px] flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-white/35">
              ⌕
            </span>
            <input
              className="field pl-9"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher un spot, une ville, un pays…"
            />
          </div>
          <select
            className="field w-auto min-w-[140px]"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            <option value="all">Tous les pays</option>
            {SURF_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            className="field w-auto min-w-[140px]"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="all">Tous niveaux</option>
            <option value="Débutant">Débutant</option>
            <option value="Intermédiaire">Intermédiaire</option>
            <option value="Confirmé">Confirmé</option>
          </select>
          <div className="flex shrink-0 gap-1 rounded-xl bg-white/5 p-1">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'map' ? 'bg-foam text-abyss' : 'text-white/60 hover:text-white'
              }`}
            >
              Carte
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                viewMode === 'list' ? 'bg-foam text-abyss' : 'text-white/60 hover:text-white'
              }`}
            >
              Liste
            </button>
          </div>
          <button
            type="button"
            onClick={locateUser}
            disabled={locating}
            className="rounded-xl border border-foam/30 bg-foam/10 px-3 py-2 text-xs font-medium text-foam transition hover:bg-foam/20 disabled:opacity-60"
          >
            {locating ? '…' : '📍 Ma position'}
          </button>
        </div>
        {locateError && (
          <p className="mt-2 text-xs text-sun">{locateError}</p>
        )}

        <p className="mt-2 text-[11px] text-white/40">
          {filtered.length} spot{filtered.length > 1 ? 's' : ''} affiché{filtered.length > 1 ? 's' : ''} ·
          OpenStreetMap
        </p>

        {viewMode === 'map' && (
          <div
            ref={containerRef}
            className="mt-3 overflow-hidden rounded-2xl border border-white/10"
            style={{ height: `${height}px`, width: '100%' }}
          />
        )}

        {viewMode === 'list' && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => flyToSpot(spot)}
                className="lift rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-foam/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-semibold">{spot.name}</h3>
                    <p className="mt-0.5 truncate text-xs text-white/45">
                      {spot.city}, {spot.country}
                    </p>
                  </div>
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium"
                    style={{ background: levelColor(spot.level) + '22', color: levelColor(spot.level) }}
                  >
                    {spot.level}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-white/55">{spot.description}</p>
              </button>
            ))}
          </div>
        )}

        {/* Detail panel */}
        {selected && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] tracking-widest text-white/40 uppercase">Fiche du spot</p>
                <h3 className="mt-1 font-display text-xl font-semibold">{selected.name}</h3>
                <p className="mt-0.5 text-xs text-white/45">
                  {selected.city}, {selected.region} · {selected.country}
                </p>
                <p className="mt-0.5 text-[11px] text-white/30">
                  {selected.lat.toFixed(4)}°, {selected.lon.toFixed(4)}°
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFavorite(selected.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs transition ${
                    favorites.includes(selected.id)
                      ? 'border-foam/40 bg-foam/15 text-foam'
                      : 'border-white/15 text-white/70 hover:border-foam/40 hover:text-foam'
                  }`}
                >
                  {favorites.includes(selected.id) ? '★ Favori' : '☆ Favori'}
                </button>
                <button
                  type="button"
                  onClick={() => flyToSpot(selected)}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-white/70 transition hover:border-foam/40 hover:text-foam"
                >
                  Centrer la carte
                </button>
                <button
                  type="button"
                  onClick={() => viewForecast(selected)}
                  className="rounded-full bg-foam px-4 py-2 text-xs font-semibold text-abyss transition hover:bg-foam/90"
                >
                  Voir la prévision surf
                </button>
              </div>
            </div>
            <p className="mt-3 text-sm text-white/65">{selected.description}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span
                className="rounded-full px-2.5 py-1 font-medium"
                style={{ background: levelColor(selected.level) + '22', color: levelColor(selected.level) }}
              >
                Niveau : {selected.level}
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-white/60">
                {selected.type}
              </span>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-white/35">
              Les conditions (vagues, vent, météo) sont récupérées en temps réel pour ces coordonnées
              via Open-Meteo. Les observations de pollution proviennent des rapports des surfeurs.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
