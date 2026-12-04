import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { SPOTS, spotFromPlace } from '../data/spots'
import { SURF_SPOTS } from '../data/surfSpots'
import { compass, fetchConditions, waveLabel, windLabel } from '../services/weather'
import { setSpotTarget } from '../lib/spotTarget'
import PlaceSearch from './PlaceSearch'
import DashboardWave from './DashboardWave'
import Conditions from './Conditions'
import SpotBoard from './SpotBoard'
import WorldMap from './WorldMap'
import OceanQuest from './OceanQuest'
import ReportForm, { formatDuration, formatReportDate } from './ReportForm'
import AdminPanel from './AdminPanel'
import Stars from './Stars'
import Chat from './Chat'

const MONTHS = ['jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'aoû', 'sep', 'oct', 'nov', 'déc']

const TAB_KEYS = ['overview', 'conditions', 'map', 'spots', 'session', 'quest', 'profil', 'surfrider']

const HASH_FOR = {
  overview: '#dashboard',
  conditions: '#conditions',
  map: '#map',
  spots: '#spots',
  session: '#session',
  quest: '#quest',
  profil: '#profil',
  surfrider: '#surfrider',
}

function Metric({ label, value, unit, hint }) {
  return (
    <div className="d-kpi p-3">
      <p className="d-label">{label}</p>
      <p className="mt-1 font-display text-lg font-semibold">
        {value ?? '—'}
        {unit && <span className="ml-1 text-[11px] font-normal text-white/45">{unit}</span>}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-white/40">{hint}</p>}
    </div>
  )
}

function StatBox({ label, value, hint, accent = false }) {
  return (
    <div className="d-kpi p-4">
      <p className={`font-display text-2xl font-semibold ${accent ? 'd-accent' : 'text-white'}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] tracking-wide text-white/50 uppercase">{label}</p>
      {hint && <p className="mt-1 text-[11px] text-white/35">{hint}</p>}
    </div>
  )
}

function FavoritesCard({ onOpen }) {
  const [ids, setIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('zahlouk:favorites') || '[]')
    } catch {
      return []
    }
  })
  useEffect(() => {
    const sync = () => {
      try {
        setIds(JSON.parse(localStorage.getItem('zahlouk:favorites') || '[]'))
      } catch {
        setIds([])
      }
    }
    window.addEventListener('storage', sync)
    window.addEventListener('zahlouk:favorites-changed', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('zahlouk:favorites-changed', sync)
    }
  }, [])
  const spots = ids.map((id) => SURF_SPOTS.find((s) => s.id === id)).filter(Boolean)
  if (!spots.length) return null
  return (
    <div className="d-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-base font-semibold">Mes spots favoris</h2>
        <span className="text-[11px] text-white/40">{spots.length}</span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {spots.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onOpen(s)}
            className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-left transition hover:border-foam/40"
          >
            <p className="truncate text-sm text-white/85">{s.name}</p>
            <p className="truncate text-[11px] text-white/40">
              {s.city}, {s.country}
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}

export default function Dashboard({ tab = 'dashboard', onNavigate }) {
  const { user, ready, openAuth, logout, updateProfile, isAdmin } = useAuth()
  const [sessions, setSessions] = useState([])
  const [conditions, setConditions] = useState(null)
  const [loadingWeather, setLoadingWeather] = useState(true)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [savingSpot, setSavingSpot] = useState(false)
  const [community, setCommunity] = useState(null)

  const [profile, setProfile] = useState({
    name: '',
    email: '',
    city: '',
    homeSpot: '',
    homeCity: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
  })
  const [coords, setCoords] = useState({ lat: null, lon: null })
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')

  const current = useMemo(() => {
    const key = TAB_KEYS.includes(tab) ? tab : 'overview'
    if (key === 'surfrider' && !isAdmin) return 'overview'
    return key
  }, [tab, isAdmin])

  const homeSpot = useMemo(() => {
    if (user?.homeSpot) {
      return {
        id: 'home',
        name: user.homeSpot,
        city: user.homeCity || user.city || '',
        lat: user.homeLat ?? SPOTS[0].lat,
        lon: user.homeLon ?? SPOTS[0].lon,
        level: 'Spot de référence',
      }
    }
    return SPOTS[0]
  }, [user])

  const loadSessions = useCallback(async () => {
    if (!user) return
    try {
      const data = await api.listSessions()
      setSessions(data.sessions)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [user])

  useEffect(() => {
    loadSessions()
    const onChange = () => loadSessions()
    window.addEventListener('zahlouk:sessions-changed', onChange)
    return () => window.removeEventListener('zahlouk:sessions-changed', onChange)
  }, [loadSessions])

  useEffect(() => {
    if (!user) return
    let alive = true
    setLoadingWeather(true)
    fetchConditions(homeSpot).then((data) => {
      if (!alive) return
      setConditions(data)
      setLoadingWeather(false)
    })
    return () => {
      alive = false
    }
  }, [user, homeSpot])

  useEffect(() => {
    if (!user || current !== 'overview') return
    let alive = true
    api
      .spotStats()
      .then((data) => {
        if (!alive) return
        const spots = data.spots || []
        setCommunity({
          reports: spots.reduce((sum, s) => sum + s.reports, 0),
          spots: spots.length,
          polluted: spots.reduce((sum, s) => sum + s.polluted, 0),
        })
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [user, current])

  useEffect(() => {
    if (!user) return
    setProfile({
      name: user.name || '',
      email: user.email || '',
      city: user.city || '',
      homeSpot: user.homeSpot || '',
      homeCity: user.homeCity || '',
      bio: user.bio || '',
      currentPassword: '',
      newPassword: '',
    })
    setCoords({ lat: user.homeLat ?? null, lon: user.homeLon ?? null })
  }, [user])

  const stats = useMemo(() => {
    const year = new Date().getFullYear()
    const thisYear = sessions.filter((s) => (s.date || '').startsWith(String(year)))
    const minutesYear = thisYear.reduce((sum, s) => sum + (s.durationMinutes || 0), 0)
    const minutesTotal = sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0)
    const polluted = sessions.filter((s) => s.pollutionVisible).length
    const trash = sessions.reduce((sum, s) => sum + (s.trashCollected || 0), 0)
    const monthly = Array.from({ length: 12 }, () => 0)
    thisYear.forEach((s) => {
      const month = Number((s.date || '').slice(5, 7)) - 1
      if (month >= 0 && month < 12) monthly[month] += s.durationMinutes || 0
    })
    const counts = sessions.reduce((acc, s) => {
      acc[s.spot] = (acc[s.spot] || 0) + 1
      return acc
    }, {})
    const favorite = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
    const rated = sessions.filter((s) => s.rating)

    return {
      year,
      sessionsYear: thisYear.length,
      hoursYear: minutesYear / 60,
      avgMinutes: thisYear.length ? minutesYear / thisYear.length : 0,
      sessionsTotal: sessions.length,
      hoursTotal: minutesTotal / 60,
      polluted,
      trash,
      spots: new Set(sessions.map((s) => s.spot)).size,
      monthly,
      maxMonth: Math.max(1, ...monthly),
      favorite: favorite ? favorite[0] : null,
      last: sessions[0] || null,
      avgRating: rated.length
        ? Math.round((rated.reduce((sum, s) => sum + s.rating, 0) / rated.length) * 10) / 10
        : null,
    }
  }, [sessions])

  const saveHomeSpot = async (place) => {
    const spot = spotFromPlace(place)
    setSavingSpot(true)
    setNotice('')
    try {
      await updateProfile({
        name: user.name,
        email: user.email,
        city: user.city || '',
        homeSpot: spot.name,
        homeCity: spot.city,
        homeLat: spot.lat,
        homeLon: spot.lon,
        bio: user.bio || '',
      })
      setNotice(`Spot de référence : ${spot.name}. Les conditions se mettent à jour.`)
    } catch (err) {
      setNotice(err.message)
    } finally {
      setSavingSpot(false)
    }
  }

  const submitProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    setProfileError('')
    setProfileMessage('')
    try {
      await updateProfile({
        ...profile,
        homeLat: coords.lat,
        homeLon: coords.lon,
      })
      setProfile((p) => ({ ...p, currentPassword: '', newPassword: '' }))
      setProfileMessage('Infos enregistrées. Ton espace est à jour.')
    } catch (err) {
      setProfileError(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  const go = (key) => {
    window.location.hash = HASH_FOR[key] || '#dashboard'
    onNavigate?.(key)
  }

  if (!ready) {
    return (
      <main className="dash-page pt-32 pb-24">
        <p className="mx-auto max-w-5xl px-4 text-sm text-white/50">Chargement de ton espace…</p>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="dash-page relative pt-28 pb-24">
        <DashboardWave className="dash-wave" />
        <div className="relative z-10 mx-auto max-w-2xl px-4">
          <div className="d-card d-card-hero p-6 text-center sm:p-10">
            <p className="d-label">Espace personnel</p>
            <h1 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
              Ton tableau de bord t'attend
            </h1>
            <p className="mt-3 text-sm text-white/60">
              Connecte-toi pour retrouver les conditions de ton spot, les rapports de la communauté,
              tes heures de surf de l'année et tes infos.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="d-btn rounded-xl px-5 py-3 text-sm"
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="d-btn-ghost rounded-xl px-5 py-3 text-sm"
              >
                Créer un compte
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const initial = user.name?.trim()?.[0]?.toUpperCase() || 'W'
  const firstName = user.name.split(' ')[0]

  const tabs = [
    { key: 'overview', label: "Vue d'ensemble" },
    { key: 'conditions', label: 'Conditions' },
    { key: 'map', label: 'Carte mondiale' },
    { key: 'spots', label: 'Spots & rapports' },
    { key: 'session', label: 'Nouveau rapport' },
    { key: 'quest', label: 'Ocean Quest' },
    { key: 'profil', label: 'Mes infos' },
    ...(isAdmin ? [{ key: 'surfrider', label: 'Surfrider' }] : []),
  ]

  return (
    <main className="dash-page pt-6 pb-16 sm:pt-8">
      <DashboardWave className="dash-wave" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-[#d6c9ff] to-[#8b7cf6] font-display text-lg font-bold text-[#0a0620] shadow-[0_14px_40px_-18px_rgba(139,124,246,0.9)]">
              {initial}
            </span>
            <div>
              <p className="d-label">Espace personnel</p>
              <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Salut {firstName}
              </h1>
              <p className="mt-1 text-[11px] text-white/45">
                {user.role === 'surfrider' ? 'Compte partenaire' : 'Surfeur'} · membre depuis{' '}
                {(user.createdAt || '').slice(0, 10)}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => go('session')}
              className="d-btn rounded-full px-4 py-2 text-xs"
            >
              + Nouveau rapport
            </button>
            <button
              type="button"
              onClick={() => go('profil')}
              className="d-btn-ghost rounded-full px-4 py-2 text-xs"
            >
              Mes infos
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#top'
                logout()
              }}
              className="d-btn-ghost rounded-full px-4 py-2 text-xs"
            >
              Déconnexion
            </button>
          </div>
        </div>

        <div className="d-tabs mt-6 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => go(t.key)}
              className={`d-tab shrink-0 px-4 py-2 text-sm font-medium whitespace-nowrap ${
                current === t.key ? 'is-active' : 'text-white/60 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">
            {error}
          </p>
        )}

        {current === 'overview' && (
          <div className="mt-6 space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            <Chat />
              <div className="d-card d-card-hero relative overflow-hidden p-4 sm:p-6">
                <div className="pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full bg-[#7c5cff]/25 blur-3xl" />
                <div className="relative flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="d-label">Conditions maintenant</p>
                    <h2 className="mt-1 font-display text-xl font-semibold sm:text-2xl">
                      {homeSpot.name}
                    </h2>
                    <p className="mt-0.5 text-xs text-white/45">
                      {homeSpot.city} · spot de référence
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#c9b8ff]/35 bg-[#c9b8ff]/10 px-3 py-1 text-[11px] text-[#d6c9ff]">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute h-full w-full animate-ping rounded-full bg-[#c9b8ff]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#c9b8ff]" />
                    </span>
                    {loadingWeather ? 'Chargement…' : 'En direct'}
                  </span>
                </div>

                <div className="relative mt-4 flex items-center gap-4 rounded-2xl border border-white/8 bg-white/[0.04] p-4">
                  <span className="text-4xl">{conditions?.weather?.icon ?? '🌊'}</span>
                  <div>
                    <p className="font-display text-3xl font-semibold">
                      {conditions?.air != null ? `${Math.round(conditions.air)}°` : '—'}
                    </p>
                    <p className="text-xs text-white/55">
                      {conditions?.weather?.label ?? 'Conditions en cours de chargement'}
                    </p>
                    {conditions?.seaTemp != null && (
                      <p className="text-[11px] text-white/35">
                        eau à {conditions.seaTemp.toFixed(1)} °C · ressenti{' '}
                        {conditions?.feels != null ? `${Math.round(conditions.feels)} °C` : '—'}
                      </p>
                    )}
                  </div>
                </div>

                <div className="relative mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Metric
                    label="Vagues"
                    value={conditions?.waves != null ? conditions.waves.toFixed(1) : null}
                    unit="m"
                    hint={waveLabel(conditions?.waves)}
                  />
                  <Metric
                    label="Période"
                    value={conditions?.period != null ? conditions.period.toFixed(0) : null}
                    unit="s"
                  />
                  <Metric
                    label="Direction houle"
                    value={conditions?.waveDir != null ? compass(conditions.waveDir) : null}
                    unit={conditions?.waveDir != null ? `${Math.round(conditions.waveDir)}°` : ''}
                  />
                  <Metric
                    label="Vent"
                    value={conditions?.wind != null ? conditions.wind.toFixed(0) : null}
                    unit="kn"
                    hint={windLabel(conditions?.wind)}
                  />
                  <Metric
                    label="Direction vent"
                    value={conditions?.windDir != null ? compass(conditions.windDir) : null}
                  />
                  <Metric
                    label="Humidité"
                    value={conditions?.humidity != null ? conditions.humidity : null}
                    unit="%"
                  />
                </div>

                <div className="relative mt-4">
                  <PlaceSearch
                    label="Changer mon spot de référence (n'importe où dans le monde)"
                    onPick={saveHomeSpot}
                  />
                  <p className="mt-2 text-[11px] text-white/35">
                    {savingSpot ? 'Enregistrement…' : notice || 'Enregistré sur ton compte.'}
                  </p>
                </div>
              </div>

              <div className="d-card p-4 sm:p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-base font-semibold">Mon année {stats.year}</h2>
                  <span className="text-[11px] text-white/40">{stats.sessionsYear} rapport(s)</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <StatBox
                    label="Heures dans l'eau"
                    value={formatDuration(stats.hoursYear * 60)}
                    accent
                  />
                  <StatBox label="Durée moyenne" value={formatDuration(stats.avgMinutes)} />
                  <StatBox label={`Rapports ${stats.year}`} value={stats.sessionsYear} />
                  <StatBox
                    label="Note moyenne"
                    value={stats.avgRating ? `${stats.avgRating}/5` : '—'}
                  />
                </div>

                <div className="mt-4">
                  <p className="d-label">Temps de surf par mois</p>
                  <div className="mt-2 flex h-24 items-end gap-1">
                    {stats.monthly.map((minutes, i) => (
                      <div key={MONTHS[i]} className="flex flex-1 flex-col items-center gap-1">
                        <div className="flex h-20 w-full items-end">
                          <div
                            title={`${MONTHS[i]} · ${formatDuration(minutes)}`}
                            className={`w-full rounded-t transition-all ${
                              minutes > 0 ? 'd-bar' : 'bg-white/6'
                            }`}
                            style={{
                              height: `${Math.max(4, (minutes / stats.maxMonth) * 100)}%`,
                            }}
                          />
                        </div>
                        <span className="text-[9px] text-white/35">{MONTHS[i]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatBox label="Rapports au total" value={stats.sessionsTotal} />
              <StatBox label="Heures cumulées" value={formatDuration(stats.hoursTotal * 60)} />
              <StatBox
                label="Déchets ramassés"
                value={stats.trash}
                hint="ramassés pendant tes sessions"
              />
              <StatBox label="Spots différents" value={stats.spots} />
            </div>

            <div className="d-card p-4 sm:p-5">
              <p className="d-label">Actions rapides</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { label: 'Explorer les spots', key: 'map' },
                  { label: 'Carte mondiale', key: 'map' },
                  { label: 'Démarrer une session', key: 'session' },
                  { label: 'Mes sessions', key: 'session' },
                  { label: 'Signaler une pollution', key: 'session' },
                  { label: 'Mes statistiques', key: 'overview' },
                ].map((a, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => go(a.key)}
                    className="d-btn-ghost rounded-xl px-3 py-2.5 text-xs"
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <FavoritesCard onOpen={(spot) => { setSpotTarget({ id: spot.id, name: spot.name, city: spot.city, lat: spot.lat, lon: spot.lon }); go('session') }} />

            {community && (
              <div className="d-card p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold">La communauté</h2>
                  <button
                    type="button"
                    onClick={() => go('spots')}
                    className="text-xs text-[#c9b8ff] transition hover:text-white"
                  >
                    Explorer les spots →
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <StatBox label="Rapports publiés" value={community.reports} />
                  <StatBox label="Spots couverts" value={community.spots} />
                  <StatBox label="Pollutions vues" value={community.polluted} />
                </div>
              </div>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="d-card p-4 sm:p-5">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-base font-semibold">Derniers rapports</h2>
                  <button
                    type="button"
                    onClick={() => go('session')}
                    className="text-xs text-[#c9b8ff] transition hover:text-white"
                  >
                    Écrire →
                  </button>
                </div>
                {sessions.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-dashed border-white/12 p-5 text-center">
                    <p className="text-sm text-white/45">Aucun rapport enregistré.</p>
                    <button
                      type="button"
                      onClick={() => go('session')}
                      className="d-btn mt-3 inline-block rounded-full px-4 py-2 text-xs"
                    >
                      Publier mon premier rapport
                    </button>
                  </div>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {sessions.slice(0, 5).map((s) => (
                      <li
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white/85">{s.spot}</p>
                          <p className="text-[11px] text-white/40">
                            {formatReportDate(s.date)} · {formatDuration(s.durationMinutes)}
                            {s.trashCollected ? ` · ${s.trashCollected} déchet(s)` : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {s.rating ? <Stars value={s.rating} size="text-xs" /> : null}
                          {s.pollutionVisible && (
                            <span className="rounded-full bg-coral/15 px-2 py-1 text-[10px] text-coral">
                              pollution
                            </span>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="d-card p-4 sm:p-5">
                <h2 className="font-display text-base font-semibold">En un coup d'œil</h2>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3 border-b border-white/6 pb-2">
                    <dt className="text-white/45">Spot favori</dt>
                    <dd className="truncate text-white/85">{stats.favorite || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/6 pb-2">
                    <dt className="text-white/45">Dernier rapport</dt>
                    <dd className="text-white/85">
                      {stats.last ? formatReportDate(stats.last.date) : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/6 pb-2">
                    <dt className="text-white/45">Ville</dt>
                    <dd className="text-white/85">{user.city || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/45">E-mail</dt>
                    <dd className="truncate text-white/85">{user.email}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => go('spots')}
                    className="d-btn-ghost rounded-xl px-4 py-2 text-xs"
                  >
                    Voir les spots
                  </button>
                  <button
                    type="button"
                    onClick={() => go('session')}
                    className="d-btn-ghost rounded-xl px-4 py-2 text-xs"
                  >
                    Mes rapports
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {current === 'conditions' && (
          <div className="mt-6">
            <Conditions
              embedded
              onReport={(spot) => {
                setSpotTarget({
                  id: spot.id,
                  name: spot.name,
                  city: spot.city,
                  lat: spot.lat,
                  lon: spot.lon,
                })
                go('session')
              }}
            />
          </div>
        )}

        {current === 'map' && (
          <div className="mt-6">
            <WorldMap
              embedded
              onSelectSpot={(spot) => {
                setSpotTarget({
                  id: spot.id,
                  name: spot.name,
                  city: spot.city,
                  lat: spot.lat,
                  lon: spot.lon,
                })
              }}
            />
          </div>
        )}

        {current === 'spots' && (
          <div className="mt-6">
            <SpotBoard onReport={() => go('session')} />
          </div>
        )}

        {current === 'session' && (
          <div className="mt-6">
            <div className="max-w-2xl">
              <p className="d-label">Nouveau rapport</p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Raconte ta session
              </h2>
              <p className="mt-2 text-sm text-white/60">
                Choisis le spot, décris la fréquentation, la pollution observée et note ton
                expérience. Ton rapport apparaît immédiatement sur la fiche du spot.
              </p>
            </div>
            <ReportForm />
          </div>
        )}

        {current === 'quest' && (
          <div className="mt-6">
            <div className="space-y-4">
              <OceanQuest />
              <Chat />
            </div>
          </div>
        )}

        {current === 'profil' && (
          <div className="mt-6 grid items-start gap-4 lg:grid-cols-[1.2fr_1fr]">
            <form onSubmit={submitProfile} className="d-card p-4 sm:p-6">
              <h2 className="font-display text-lg font-semibold">Mes informations</h2>
              <p className="mt-1 text-xs text-white/45">
                Ton profil et ton spot de référence, utilisés dans tout ton espace.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="d-label">Nom du waterman</span>
                  <input
                    className="field mt-1"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    required
                  />
                </label>
                <label className="block">
                  <span className="d-label">Ville</span>
                  <input
                    className="field mt-1"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                    placeholder="Biarritz"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="d-label">E-mail</span>
                  <input
                    className="field mt-1"
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    required
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="d-label">Spot de référence</span>
                  <input
                    className="field mt-1"
                    value={profile.homeSpot}
                    onChange={(e) => setProfile({ ...profile, homeSpot: e.target.value })}
                    placeholder="Côte des Basques"
                  />
                </label>
              </div>

              <div className="mt-3">
                <PlaceSearch
                  label="Choisir le spot de référence pour la météo (recherche mondiale)"
                  onPick={(place) => {
                    const spot = spotFromPlace(place)
                    setProfile((p) => ({
                      ...p,
                      homeSpot: spot.name,
                      homeCity: spot.city,
                    }))
                    setCoords({ lat: spot.lat, lon: spot.lon })
                    setProfileMessage(
                      `${spot.name} sélectionné — clique sur « Enregistrer mes infos » pour valider.`,
                    )
                  }}
                />
              </div>

              <label className="mt-3 block">
                <span className="d-label">Bio (optionnel)</span>
                <textarea
                  className="field mt-1 min-h-[80px] resize-y"
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                  maxLength={500}
                  placeholder="Ton niveau, ta planche, ton spot préféré…"
                />
              </label>

              <div className="mt-5 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <p className="d-label">Changer de mot de passe</p>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <input
                    className="field"
                    type="password"
                    value={profile.currentPassword}
                    onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
                    placeholder="Mot de passe actuel"
                    autoComplete="current-password"
                  />
                  <input
                    className="field"
                    type="password"
                    value={profile.newPassword}
                    onChange={(e) => setProfile({ ...profile, newPassword: e.target.value })}
                    placeholder="Nouveau (6 caractères min.)"
                    autoComplete="new-password"
                  />
                </div>
                <p className="mt-2 text-[11px] text-white/35">
                  Laisse vide pour garder le mot de passe actuel.
                </p>
              </div>

              {profileError && (
                <p className="mt-3 rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-sm text-coral">
                  {profileError}
                </p>
              )}
              {profileMessage && (
                <p className="mt-3 rounded-xl border border-[#c9b8ff]/35 bg-[#c9b8ff]/10 px-3 py-2 text-sm text-[#d6c9ff]">
                  {profileMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="d-btn mt-4 w-full rounded-xl px-4 py-3 text-sm disabled:opacity-60"
              >
                {savingProfile ? 'Enregistrement…' : 'Enregistrer mes infos'}
              </button>
            </form>

            <div className="space-y-4">
              <div className="d-card p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold">Mon compte</h3>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3 border-b border-white/6 pb-2">
                    <dt className="text-white/45">Rôle</dt>
                    <dd className="text-white/85">
                      {user.role === 'surfrider' ? 'Partenaire' : 'Surfeur'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-b border-white/6 pb-2">
                    <dt className="text-white/45">Inscrit le</dt>
                    <dd className="text-white/85">
                      {formatReportDate((user.createdAt || '').slice(0, 10))}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-white/45">Spot de référence</dt>
                    <dd className="truncate text-white/85">{user.homeSpot || '—'}</dd>
                  </div>
                </dl>
              </div>

              <div className="d-card p-4 sm:p-5">
                <h3 className="font-display text-base font-semibold">Mes données</h3>
                <p className="mt-2 text-xs leading-relaxed text-white/45">
                  Retrouve l'historique de tes rapports, explore les spots de la communauté ou
                  supprime les rapports dont tu n'as plus besoin.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => go('session')}
                    className="d-btn-ghost inline-block rounded-xl px-4 py-2 text-xs"
                  >
                    Voir mes rapports
                  </button>
                  <button
                    type="button"
                    onClick={() => go('spots')}
                    className="d-btn-ghost inline-block rounded-xl px-4 py-2 text-xs"
                  >
                    Explorer les spots
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {current === 'surfrider' && (
          <div className="mt-6">
            <AdminPanel embedded />
          </div>
        )}
      </div>
    </main>
  )
}
