import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function AuthModal() {
  const { authMode, closeAuth, login, register } = useAuth()
  const [mode, setMode] = useState(authMode || 'login')
  const [form, setForm] = useState({ name: '', email: '', password: '', city: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const firstField = useRef(null)

  useEffect(() => {
    if (!authMode) return
    setMode(authMode)
    setError('')
    const id = setTimeout(() => firstField.current?.focus(), 80)
    return () => clearTimeout(id)
  }, [authMode])

  useEffect(() => {
    if (!authMode) return
    const onKey = (e) => e.key === 'Escape' && closeAuth()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [authMode, closeAuth])

  if (!authMode) return null

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (mode === 'login') {
        await login(form.email.trim(), form.password)
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          city: form.city.trim(),
        })
      }
      setForm({ name: '', email: '', password: '', city: '' })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center">
      <button
        type="button"
        aria-label="Fermer"
        onClick={closeAuth}
        className="absolute inset-0 bg-abyss/80 backdrop-blur-sm"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Connexion zahlouk"
        className="relative w-full max-w-md rounded-t-3xl border border-white/10 bg-deep/95 p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto mb-5 h-1 w-12 rounded-full bg-white/15 sm:hidden" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-foam uppercase">Compte zahlouk</p>
            <h3 className="mt-2 font-display text-2xl font-semibold">
              {mode === 'login' ? 'Content de te revoir' : 'Rejoins la communauté'}
            </h3>
          </div>
          <button
            type="button"
            onClick={closeAuth}
            aria-label="Fermer"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/60"
          >
            ✕
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1">
          {['login', 'register'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m)
                setError('')
              }}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                mode === m ? 'bg-foam text-abyss' : 'text-white/60'
              }`}
            >
              {m === 'login' ? 'Connexion' : 'Créer un compte'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 space-y-3">
          {mode === 'register' && (
            <>
              <label className="block">
                <span className="text-xs tracking-wide text-white/50 uppercase">Nom du waterman</span>
                <input
                  ref={firstField}
                  className="field mt-1"
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Alex"
                  autoComplete="name"
                  required
                />
              </label>
              <label className="block">
                <span className="text-xs tracking-wide text-white/50 uppercase">Ville (optionnel)</span>
                <input
                  className="field mt-1"
                  value={form.city}
                  onChange={set('city')}
                  placeholder="Biarritz"
                  autoComplete="address-level2"
                />
              </label>
            </>
          )}

          <label className="block">
            <span className="text-xs tracking-wide text-white/50 uppercase">E-mail</span>
            <input
              ref={mode === 'login' ? firstField : undefined}
              className="field mt-1"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="toi@exemple.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs tracking-wide text-white/50 uppercase">Mot de passe</span>
            <input
              className="field mt-1"
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder="6 caractères minimum"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              required
            />
          </label>

          {error && (
            <p className="rounded-xl border border-coral/30 bg-coral/10 px-3 py-2 text-sm text-coral">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-2 w-full rounded-xl bg-foam px-4 py-3.5 text-sm font-semibold text-abyss transition hover:bg-foam/90 disabled:opacity-60"
          >
            {busy ? 'Un instant…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>

        <p className="mt-4 text-[11px] leading-relaxed text-white/35">
          {mode === 'register'
            ? 'Ton compte te donne accès aux conditions, aux spots de la communauté et à la publication de tes rapports. Tu arrives ensuite sur ton tableau de bord.'
            : 'Après connexion, tu arrives sur ton tableau de bord : conditions, spots, rapports et profil.'}
        </p>
      </div>
    </div>
  )
}
