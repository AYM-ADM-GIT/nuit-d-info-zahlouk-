import { useCallback, useEffect, useMemo, useState } from 'react'
import { SPOTS, spotFromPlace } from '../data/spots'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { setPendingSession } from '../lib/pending'
import { consumeSpotTarget } from '../lib/spotTarget'
import PlaceSearch from './PlaceSearch'
import Stars from './Stars'

// Les données suivies par Surfrider, complétées par ce que les surfeurs
// manipulent réellement avant et après une session.
export const PRODUCTS = [
  { key: 'sunscreen', label: 'Crème solaire' },
  { key: 'perfume', label: 'Parfum / déodorant' },
  { key: 'moisturizer', label: 'Crème hydratante' },
  { key: 'makeup', label: 'Maquillage' },
  { key: 'fuel', label: 'Essence' },
  { key: 'cigarette', label: 'Cigarette' },
  { key: 'fertilizer', label: 'Engrais / pesticides' },
  { key: 'paint', label: 'Peintures' },
  { key: 'wax', label: 'Wax de surf' },
  { key: 'neoprene', label: 'Nettoyant néoprène' },
  { key: 'shampoo', label: 'Gel douche / shampoing' },
  { key: 'resin', label: 'Résine / réparation' },
  { key: 'packaging', label: 'Emballages / snacks' },
  { key: 'drinks', label: 'Canettes / bouteilles' },
  { key: 'other', label: 'Autre' },
]

export const POLLUTION_TYPES = [
  { key: 'plastic', label: 'Déchets / plastique' },
  { key: 'chemical', label: 'Chimique' },
  { key: 'bacterial', label: 'Bactériologique' },
  { key: 'dangerous', label: 'Objet dangereux' },
  { key: 'other', label: 'Autre' },
]

const pad = (n) => String(n).padStart(2, '0')

const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const timeNow = () => {
  const d = new Date()
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const toMinutes = (time) => {
  if (!time || !time.includes(':')) return null
  const [h, m] = time.split(':').map(Number)
  if (Number.isNaN(h) || Number.isNaN(m)) return null
  return h * 60 + m
}

export const formatDuration = (minutes) => {
  if (!minutes) return '0 min'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${pad(m)}` : `${h} h`
}

export const formatReportDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

const formatClock = (seconds) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

const durationOf = (f) => {
  const start = toMinutes(f.startTime)
  const end = toMinutes(f.endTime)
  if (end != null && start != null) return end >= start ? end - start : end + 1440 - start
  return 0
}

const TIMER_KEY = 'zahlouk:timer'

const freshForm = () => ({
  waterman: '',
  spot: SPOTS[0].name,
  city: SPOTS[0].city,
  lat: SPOTS[0].lat,
  lon: SPOTS[0].lon,
  date: todayISO(),
  startTime: timeNow(),
  endTime: '',
  rating: 0,
  swimmers: 0,
  waterUsers: 0,
  boatsFishing: 0,
  boatsLeisure: 0,
  boatsSailing: 0,
  products: [],
  pollutionVisible: false,
  pollutionTypes: [],
  pollutionNotes: '',
  trashCollected: 0,
  notes: '',
})

function Card({ title, step, children }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="flex items-center gap-2">
        {step && (
          <span className="grid h-6 w-6 place-items-center rounded-full bg-foam/15 text-[11px] font-semibold text-foam">
            {step}
          </span>
        )}
        <h3 className="font-display text-base font-semibold">{title}</h3>
      </div>
      <div className="mt-4">{children}</div>
    </div>
  )
}

function Counter({ label, value, onChange, max = 9999 }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-3 py-2">
      <span className="text-xs leading-tight text-white/60">{label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Diminuer ${label}`}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-white/70 active:bg-white/10"
        >
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          value={value}
          onChange={(e) => onChange(Math.max(0, Math.min(max, Number(e.target.value) || 0)))}
          className="w-12 bg-transparent text-center text-sm font-semibold text-foam outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          aria-label={`Augmenter ${label}`}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-white/70 active:bg-white/10"
        >
          +
        </button>
      </div>
    </div>
  )
}

function Chip({ active, children, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1.5 text-xs transition ${
        active
          ? 'border-foam/50 bg-foam/15 text-foam'
          : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25'
      }`}
    >
      {children}
    </button>
  )
}

export default function ReportForm({ onSaved }) {
  const { user, openAuth } = useAuth()
  const [form, setForm] = useState(freshForm)
  const [selectId, setSelectId] = useState(SPOTS[0].id)
  const [customSpot, setCustomSpot] = useState(null)
  const [customProducts, setCustomProducts] = useState([])
  const [customInput, setCustomInput] = useState('')
  const [timer, setTimer] = useState(() => {
    try {
      const raw = localStorage.getItem(TIMER_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  })
  const [tick, setTick] = useState(Date.now())
  const [reports, setReports] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  const options = useMemo(() => (customSpot ? [...SPOTS, customSpot] : SPOTS), [customSpot])

  useEffect(() => {
    if (user?.name) setForm((f) => (f.waterman ? f : { ...f, waterman: user.name }))
  }, [user])

  // Spot choisi depuis la fiche d'un spot (onglet « Spots »).
  useEffect(() => {
    const target = consumeSpotTarget()
    if (!target) return
    const known = SPOTS.find((s) => s.id === target.id)
    if (!known) setCustomSpot({ ...target, level: 'Tous niveaux', type: 'Spot' })
    setSelectId(target.id)
    setForm((f) => ({
      ...f,
      spot: target.name,
      city: target.city,
      lat: target.lat,
      lon: target.lon,
    }))
  }, [])

  useEffect(() => {
    if (!timer) return
    const id = setInterval(() => setTick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [timer])

  const elapsedSeconds = timer ? Math.max(0, Math.floor((tick - new Date(timer.startedAt).getTime()) / 1000)) : 0

  const duration = useMemo(() => {
    const fromClock = durationOf(form)
    if (fromClock) return fromClock
    if (timer) return Math.floor(elapsedSeconds / 60)
    return 0
  }, [form, timer, elapsedSeconds])

  const loadReports = useCallback(async () => {
    if (!user) {
      setReports([])
      return
    }
    try {
      const data = await api.listSessions()
      setReports(data.sessions)
    } catch {
      /* hors ligne : liste vide */
    }
  }, [user])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setNumber = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  const toggleList = (key, value) =>
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }))

  const selectSpot = (id) => {
    const spot = options.find((s) => s.id === id)
    if (!spot) return
    setSelectId(id)
    setForm((f) => ({ ...f, spot: spot.name, city: spot.city, lat: spot.lat, lon: spot.lon }))
  }

  const startTimer = () => {
    const now = new Date()
    const started = { startedAt: now.toISOString(), spot: form.spot }
    setTimer(started)
    try {
      localStorage.setItem(TIMER_KEY, JSON.stringify(started))
    } catch {
      /* ignore */
    }
    setForm((f) => ({ ...f, startTime: timeNow(), endTime: '' }))
    setSaved('')
    setError('')
  }

  const stopTimer = () => {
    setForm((f) => ({ ...f, endTime: timeNow() }))
    setTimer(null)
    try {
      localStorage.removeItem(TIMER_KEY)
    } catch {
      /* ignore */
    }
  }

  const addCustomProduct = () => {
    const value = customInput.trim()
    if (value.length < 2) return
    setCustomProducts((list) =>
      list.some((p) => p.toLowerCase() === value.toLowerCase()) ? list : [...list, value],
    )
    setCustomInput('')
  }

  const send = useCallback(
    async (payload) => {
      setSaving(true)
      setError('')
      setSaved('')
      try {
        await api.createSession(payload)
        setSaved('Rapport publié. Merci, ces données servent la qualité des eaux.')
        setPendingSession(false)
        stopTimer()
        setCustomProducts([])
        setForm((f) => ({
          ...freshForm(),
          spot: f.spot,
          city: f.city,
          lat: f.lat,
          lon: f.lon,
          waterman: f.waterman || user?.name || '',
          startTime: timeNow(),
        }))
        await loadReports()
        window.dispatchEvent(new Event('zahlouk:sessions-changed'))
        onSaved?.()
      } catch (err) {
        setError(err.message)
      } finally {
        setSaving(false)
      }
    },
    [loadReports, onSaved, user],
  )

  useEffect(() => {
    const onAuthClosed = () => {
      if (user) return
      setPendingSession(false)
    }
    window.addEventListener('zahlouk:auth-closed', onAuthClosed)
    return () => window.removeEventListener('zahlouk:auth-closed', onAuthClosed)
  }, [user])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved('')

    if (!form.rating) {
      setError('Ajoute une note à ton expérience (1 à 5 étoiles).')
      return
    }

    const payload = {
      ...form,
      productsOther: customProducts.join(', '),
      durationMinutes: duration,
      waterman: form.waterman || user?.name || '',
    }

    if (!user) {
      setPendingSession(true, payload)
      setError(
        'Connecte-toi ou crée un compte : ton rapport est gardé et publié automatiquement dès la connexion.',
      )
      openAuth('login')
      return
    }
    await send(payload)
  }

  const remove = async (id) => {
    if (!window.confirm('Supprimer ce rapport ?')) return
    try {
      await api.deleteSession(id)
      await loadReports()
      window.dispatchEvent(new Event('zahlouk:sessions-changed'))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      {!user && (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-sun/25 bg-sun/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-white/70">
            Tu peux tout remplir sans compte. À l'envoi, la connexion s'ouvre et ton rapport est
            publié automatiquement — rien n'est perdu.
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="rounded-full bg-foam px-4 py-2 text-xs font-semibold text-abyss"
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => openAuth('register')}
              className="rounded-full border border-white/15 px-4 py-2 text-xs text-white/80"
            >
              Créer un compte
            </button>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="mt-6 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <Card title="Ta session" step="1">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Nom</span>
                <input
                  className="field mt-1"
                  value={form.waterman}
                  onChange={set('waterman')}
                  placeholder="Ton nom"
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Date</span>
                <input
                  className="field mt-1"
                  type="date"
                  value={form.date}
                  onChange={set('date')}
                  required
                />
              </label>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Spot</span>
                <select className="field mt-1" value={selectId} onChange={(e) => selectSpot(e.target.value)}>
                  {options.map((s) => (
                    <option key={s.id} value={s.id} className="bg-deep">
                      {s.name} — {s.city}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Ville</span>
                <input className="field mt-1" value={form.city} onChange={set('city')} required />
              </label>
            </div>

            <div className="mt-3">
              <PlaceSearch
                label="Spot absent de la liste ? Cherche-le n'importe où dans le monde"
                onPick={(place) => {
                  const spot = spotFromPlace(place)
                  setCustomSpot(spot)
                  setSelectId(spot.id)
                  setForm((f) => ({ ...f, spot: spot.name, city: spot.city, lat: spot.lat, lon: spot.lon }))
                }}
              />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Début</span>
                <input
                  className="field mt-1"
                  type="time"
                  value={form.startTime}
                  onChange={set('startTime')}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Fin</span>
                <input className="field mt-1" type="time" value={form.endTime} onChange={set('endTime')} />
              </label>
              <div className="col-span-2 sm:col-span-1">
                <span className="text-[11px] tracking-widest text-white/40 uppercase">Durée</span>
                <p className="mt-1 rounded-xl border border-foam/20 bg-foam/[0.07] px-3 py-2.5 font-display text-base font-semibold text-foam">
                  {formatDuration(duration)}
                </p>
              </div>
            </div>
          </Card>

          <Card title="Fréquentation du spot" step="2">
            <div className="grid gap-2 sm:grid-cols-2">
              <Counter label="Baigneurs" value={form.swimmers} onChange={setNumber('swimmers')} />
              <Counter
                label="Pratiquants nautiques"
                value={form.waterUsers}
                onChange={setNumber('waterUsers')}
              />
            </div>
            <p className="mt-4 mb-2 text-[11px] tracking-widest text-white/40 uppercase">
              Bateaux sur zone
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              <Counter
                label="Pêche"
                value={form.boatsFishing}
                onChange={setNumber('boatsFishing')}
                max={999}
              />
              <Counter
                label="Loisir"
                value={form.boatsLeisure}
                onChange={setNumber('boatsLeisure')}
                max={999}
              />
              <Counter
                label="À voiles"
                value={form.boatsSailing}
                onChange={setNumber('boatsSailing')}
                max={999}
              />
            </div>
          </Card>

          <Card title="Produits utilisés dans la journée" step="3">
            <div className="flex flex-wrap gap-2">
              {PRODUCTS.map((p) => (
                <Chip
                  key={p.key}
                  active={form.products.includes(p.key)}
                  onClick={() => toggleList('products', p.key)}
                >
                  {p.label}
                </Chip>
              ))}
            </div>

            <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
              <p className="px-1 text-[11px] text-white/40">
                Un autre produit ? Écris-le et ajoute-le à la liste.
              </p>
              <div className="mt-1.5 flex gap-2">
                <input
                  className="field"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addCustomProduct()
                    }
                  }}
                  placeholder="Wax bio, gel douche, résine…"
                  maxLength={40}
                />
                <button
                  type="button"
                  onClick={addCustomProduct}
                  disabled={customInput.trim().length < 2}
                  className="shrink-0 rounded-xl bg-foam/15 px-3 text-xs font-semibold text-foam ring-1 ring-foam/30 disabled:opacity-40"
                >
                  + Ajouter
                </button>
              </div>
              {customProducts.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {customProducts.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 rounded-full border border-foam/40 bg-foam/10 px-3 py-1 text-xs text-foam"
                    >
                      {p}
                      <button
                        type="button"
                        aria-label={`Retirer ${p}`}
                        onClick={() => setCustomProducts((list) => list.filter((v) => v !== p))}
                        className="text-foam/60 hover:text-foam"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>

          <Card title="Pollution observée" step="4">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, pollutionVisible: !f.pollutionVisible }))}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                form.pollutionVisible
                  ? 'border-coral/40 bg-coral/10'
                  : 'border-white/10 bg-white/[0.02]'
              }`}
            >
              <span className="text-sm text-white/80">J'ai vu une pollution pendant la session</span>
              <span
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  form.pollutionVisible ? 'bg-coral' : 'bg-white/15'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                    form.pollutionVisible ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </span>
            </button>

            {form.pollutionVisible && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {POLLUTION_TYPES.map((p) => (
                    <Chip
                      key={p.key}
                      active={form.pollutionTypes.includes(p.key)}
                      onClick={() => toggleList('pollutionTypes', p.key)}
                    >
                      {p.label}
                    </Chip>
                  ))}
                </div>
                <textarea
                  className="field min-h-[80px] resize-y"
                  value={form.pollutionNotes}
                  onChange={set('pollutionNotes')}
                  placeholder="Décris ce que tu as vu (déchets, odeur, couleur de l'eau…)"
                />
              </div>
            )}

            <div className="mt-3">
              <Counter
                label="Déchets ramassés (facultatif)"
                value={form.trashCollected}
                onChange={setNumber('trashCollected')}
                max={999}
              />
            </div>

            <label className="mt-3 block">
              <span className="text-[11px] tracking-widest text-white/40 uppercase">Notes libres</span>
              <textarea
                className="field mt-1 min-h-[64px] resize-y"
                value={form.notes}
                onChange={set('notes')}
                placeholder="Houle, courant, ambiance…"
              />
            </label>
          </Card>

          <div className="rounded-2xl border border-foam/25 bg-gradient-to-r from-foam/12 via-foam/5 to-transparent p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/85">
                {user ? 'Tout est prêt ?' : 'Une dernière étape avant la publication'}
              </p>
              <p className="mt-0.5 text-xs text-white/50">
                {user
                  ? 'Ton rapport rejoint la fiche du spot et les données Surfrider.'
                  : 'Clique : la connexion s’ouvre, puis ton rapport est publié automatiquement.'}
              </p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-3 w-full rounded-xl bg-foam px-5 py-3.5 text-sm font-semibold text-abyss transition hover:bg-foam/90 disabled:opacity-60 sm:mt-0 sm:w-auto"
            >
              {saving ? 'Envoi…' : user ? 'Publier mon rapport' : 'Se connecter et publier'}
            </button>
          </div>
        </div>

        <aside className="space-y-3 lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-deep/90 via-abyss to-abyss p-5">
            <p className="text-[11px] tracking-widest text-white/40 uppercase">Chrono de session</p>
            <p className="mt-2 font-display text-4xl font-semibold tabular-nums text-foam">
              {timer ? formatClock(elapsedSeconds) : formatDuration(duration)}
            </p>
            <p className="mt-1 text-xs text-white/45">
              {timer
                ? `En cours · ${form.spot}`
                : duration
                  ? `${form.startTime} → ${form.endTime || '—'}`
                  : "Démarre le chrono quand tu entres à l'eau."}
            </p>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {timer ? (
                <button
                  type="button"
                  onClick={stopTimer}
                  className="rounded-xl border border-coral/40 bg-coral/15 px-4 py-3 text-sm font-semibold text-coral"
                >
                  Terminer la session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startTimer}
                  className="rounded-xl bg-foam/15 px-4 py-3 text-sm font-semibold text-foam ring-1 ring-foam/30 transition hover:bg-foam/25"
                >
                  ▶ Démarrer le chrono
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-foam px-4 py-3 text-sm font-semibold text-abyss transition hover:bg-foam/90 disabled:opacity-60"
              >
                {saving ? 'Envoi…' : user ? 'Publier le rapport' : 'Se connecter et publier'}
              </button>
            </div>

            {error && (
              <p className="mt-3 rounded-lg border border-coral/30 bg-coral/10 px-3 py-2 text-xs text-coral">
                {error}
              </p>
            )}
            {saved && (
              <p className="mt-3 rounded-lg border border-foam/30 bg-foam/10 px-3 py-2 text-xs text-foam">
                {saved}
              </p>
            )}
            {user && (
              <p className="mt-3 text-[11px] text-white/35">
                Publié en tant que {user.name}
                {user.role === 'surfrider' ? ' · partenaire Surfrider' : ''}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[11px] tracking-widest text-white/40 uppercase">Note de la session</p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <Stars
                value={form.rating}
                onChange={(value) => setForm((f) => ({ ...f, rating: value }))}
                size="text-2xl"
              />
              <span className="text-xs text-white/45">{form.rating ? `${form.rating}/5` : '—'}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/35">
              Cette note s'affiche sur la fiche du spot, avec ton rapport.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
            <p className="text-[11px] tracking-widest text-white/40 uppercase">Données envoyées</p>
            <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-white/45">
              <li>· spot, ville, date, horaires et durée</li>
              <li>· fréquentation, bateaux, note de session</li>
              <li>· produits utilisés</li>
              <li>· pollution observée et déchets ramassés</li>
            </ul>
          </div>
        </aside>
      </form>

      {user && (
        <div className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <h3 className="font-display text-xl font-semibold">Mes rapports</h3>
            <span className="text-xs text-white/40">{reports.length} publié(s)</span>
          </div>

          {reports.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-white/10 p-6 text-center text-sm text-white/40">
              Aucun rapport pour l'instant. Le premier alimentera la fiche de ton spot.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {reports.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.03] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white/85">
                      {s.spot} <span className="text-white/40">· {s.city}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-white/40">
                      {formatReportDate(s.date)} · {s.startTime}
                      {s.endTime ? ` → ${s.endTime}` : ''} · {formatDuration(s.durationMinutes)} ·{' '}
                      {s.swimmers + s.waterUsers} personnes
                      {s.trashCollected ? ` · ${s.trashCollected} déchet(s)` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.rating ? <Stars value={s.rating} size="text-xs" /> : null}
                    {s.pollutionVisible && (
                      <span className="rounded-full bg-coral/15 px-2 py-1 text-[11px] text-coral">
                        pollution
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/45 transition hover:border-coral/40 hover:text-coral"
                    >
                      Supprimer
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
