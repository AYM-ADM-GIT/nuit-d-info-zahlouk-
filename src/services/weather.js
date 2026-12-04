// Conditions réelles via Open-Meteo (air + vent) et Open-Meteo Marine (houle,
// température de l'eau). Aucune clé API, aucune restriction de pays : on passe
// simplement les coordonnées du spot choisi.
// En cas d'échec réseau, un jeu de démo clairement marqué est renvoyé.

const CACHE_PREFIX = 'zahlouk:conditions:v2:'
const CACHE_TTL = 10 * 60 * 1000 // 10 min

const WEATHER_CODES = {
  0: { label: 'Ciel dégagé', icon: '☀️' },
  1: { label: 'Plutôt dégagé', icon: '🌤️' },
  2: { label: 'Partiellement nuageux', icon: '⛅' },
  3: { label: 'Couvert', icon: '☁️' },
  45: { label: 'Brouillard', icon: '🌫️' },
  48: { label: 'Brouillard givrant', icon: '🌫️' },
  51: { label: 'Bruine légère', icon: '🌦️' },
  53: { label: 'Bruine', icon: '🌦️' },
  55: { label: 'Bruine forte', icon: '🌧️' },
  61: { label: 'Pluie légère', icon: '🌦️' },
  63: { label: 'Pluie', icon: '🌧️' },
  65: { label: 'Pluie forte', icon: '🌧️' },
  80: { label: 'Averses', icon: '🌦️' },
  81: { label: 'Averses modérées', icon: '🌧️' },
  82: { label: 'Averses violentes', icon: '⛈️' },
  95: { label: 'Orage', icon: '⛈️' },
  96: { label: 'Orage avec grêle', icon: '⛈️' },
  99: { label: 'Orage violent', icon: '⛈️' },
}

export const windLabel = (kn) => {
  if (kn == null) return '—'
  if (kn < 6) return 'Calme'
  if (kn < 12) return 'Léger'
  if (kn < 18) return 'Modéré'
  if (kn < 25) return 'Fort'
  return 'Très fort'
}

export const waveLabel = (m) => {
  if (m == null) return '—'
  if (m < 0.4) return 'Plat'
  if (m < 0.9) return 'Petit'
  if (m < 1.6) return 'Bon'
  if (m < 2.4) return 'Solide'
  return 'Gros'
}

const compass = (deg) => {
  if (deg == null) return '—'
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  return dirs[Math.round(deg / 45) % 8]
}

const keyFor = (spot) => {
  const id = spot.id || `geo-${Number(spot.lat).toFixed(3)}-${Number(spot.lon).toFixed(3)}`
  return CACHE_PREFIX + id
}

const sample = (spot) => ({
  source: 'demo',
  weather: { label: 'Partiellement nuageux', icon: '⛅' },
  air: 21.4,
  wind: 11.2,
  windDir: 62,
  humidity: 68,
  waves: 1.1,
  period: 8.4,
  waveDir: 48,
  seaTemp: 19.2,
  fetchedAt: new Date().toISOString(),
  spotId: spot.id,
})

function readCache(spot) {
  try {
    const raw = localStorage.getItem(keyFor(spot))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (Date.now() - new Date(parsed.fetchedAt).getTime() > CACHE_TTL) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(spot, data) {
  try {
    localStorage.setItem(keyFor(spot), JSON.stringify(data))
  } catch {
    /* quota / mode privé : on ignore */
  }
}

export async function fetchConditions(spot) {
  const cached = readCache(spot)
  if (cached) return cached

  const params = `latitude=${spot.lat}&longitude=${spot.lon}&timezone=auto`
  const airUrl =
    `https://api.open-meteo.com/v1/forecast?${params}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
    '&daily=temperature_2m_max,temperature_2m_min,weather_code' +
    '&forecast_days=7&wind_speed_unit=kn'
  const seaUrl =
    `https://marine-api.open-meteo.com/v1/marine?${params}` +
    '&current=wave_height,wave_period,wave_direction,sea_surface_temperature' +
    '&daily=wave_height_max,wave_period_max&forecast_days=7'

  try {
    const [airRes, seaRes] = await Promise.all([fetch(airUrl), fetch(seaUrl)])
    if (!airRes.ok) throw new Error('weather http ' + airRes.status)
    const air = await airRes.json()
    const sea = seaRes.ok ? await seaRes.json() : null

    const a = air.current ?? {}
    const s = sea?.current ?? {}
    const code = WEATHER_CODES[a.weather_code] ?? { label: 'Conditions variables', icon: '🌊' }

    const days = (air.daily?.time || []).map((date, i) => ({
      date,
      tMax: air.daily.temperature_2m_max?.[i] ?? null,
      tMin: air.daily.temperature_2m_min?.[i] ?? null,
      code: air.daily.weather_code?.[i],
      waves: sea?.daily?.wave_height_max?.[i] ?? null,
      period: sea?.daily?.wave_period_max?.[i] ?? null,
    }))

    const data = {
      source: 'live',
      weather: { label: code.label, icon: code.icon },
      air: a.temperature_2m ?? null,
      feels: a.apparent_temperature ?? null,
      wind: a.wind_speed_10m ?? null,
      gusts: a.wind_gusts_10m ?? null,
      windDir: a.wind_direction_10m ?? null,
      humidity: a.relative_humidity_2m ?? null,
      waves: s.wave_height ?? null,
      period: s.wave_period ?? null,
      waveDir: s.wave_direction ?? null,
      seaTemp: s.sea_surface_temperature ?? null,
      daily: days,
      fetchedAt: new Date().toISOString(),
      spotId: spot.id,
    }
    writeCache(spot, data)
    return data
  } catch {
    return sample(spot)
  }
}

// Géocodage mondial Open-Meteo : n'importe quelle ville / spot.
export async function searchPlaces(query) {
  const q = query.trim()
  if (q.length < 2) return []
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}` +
      '&count=6&language=fr&format=json',
  )
  if (!res.ok) throw new Error('Recherche indisponible')
  const data = await res.json()
  return (data.results || []).map((r) => ({
    id: `geo-${r.id}`,
    name: r.name,
    city: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }))
}

export { compass }
