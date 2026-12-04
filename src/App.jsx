import { useCallback, useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { api } from './lib/api'
import { clearPendingSession, getPendingPayload } from './lib/pending'
import AuthModal from './components/AuthModal'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Ticker from './components/Ticker'
import Conditions from './components/Conditions'
import SpotsGrid from './components/SpotsGrid'
import WorldMap from './components/WorldMap'
import SessionTracker from './components/SessionTracker'
import Dashboard from './components/Dashboard'
import Roadmap from './components/Roadmap'
import Footer from './components/Footer'

// Onglets de l'espace personnel, accessibles par hash après connexion.
const DASH_TABS = ['dashboard', 'conditions', 'spots', 'session', 'quest', 'profil', 'surfrider']
const GATED = ['dashboard', 'quest', 'profil', 'surfrider']

function Shell() {
  const { user } = useAuth()
  const [tab, setTab] = useState('dashboard')
  const [view, setView] = useState('home') // 'home' | 'dashboard' | 'map'
  const [flash, setFlash] = useState('')

  const sync = useCallback(() => {
    const hash = window.location.hash.replace('#', '')
    const isDash = DASH_TABS.includes(hash) && (user || GATED.includes(hash))

    if (hash === 'map') {
      // Les utilisateurs connectés voient la carte dans l'espace personnel (thème dashboard).
      if (user) {
        setView('dashboard')
        setTab('map')
        window.scrollTo({ top: 0 })
        return
      }
      setView('map')
      window.scrollTo({ top: 0 })
      return
    }

    if (isDash) {
      setView('dashboard')
      setTab(hash)
      window.scrollTo({ top: 0 })
      return
    }

    setView('home')
    if (hash && hash !== 'top') {
      setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' }), 90)
    } else {
      window.scrollTo({ top: 0 })
    }
  }, [user])

  useEffect(() => {
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [sync])

  // Rapport rempli sans compte : envoyé dès la connexion, puis tableau de bord.
  useEffect(() => {
    if (!user) return
    const payload = getPendingPayload()
    if (!payload) return
    clearPendingSession()
    api
      .createSession(payload)
      .then(() => {
        window.dispatchEvent(new Event('zahlouk:sessions-changed'))
        setFlash('Ton rapport est publié. Merci, il alimente la fiche du spot.')
        window.location.hash = '#dashboard'
      })
      .catch((err) => setFlash(err.message))
  }, [user])

  // Connexion sans rapport en attente : on ouvre l'espace personnel.
  useEffect(() => {
    const onAuth = () => {
      if (getPendingPayload()) return
      window.location.hash = '#dashboard'
    }
    const onClosed = () => clearPendingSession()
    window.addEventListener('zahlouk:auth', onAuth)
    window.addEventListener('zahlouk:auth-closed', onClosed)
    return () => {
      window.removeEventListener('zahlouk:auth', onAuth)
      window.removeEventListener('zahlouk:auth-closed', onClosed)
    }
  }, [])

  useEffect(() => {
    if (!flash) return
    const id = setTimeout(() => setFlash(''), 6000)
    return () => clearTimeout(id)
  }, [flash])

  return (
    <div className="min-h-screen bg-abyss">
      {view !== 'dashboard' && <Navbar />}
      {view === 'dashboard' ? (
        <Dashboard tab={tab} onNavigate={setTab} />
      ) : view === 'map' ? (
        <main className="pt-24">
          <WorldMap />
        </main>
      ) : (
        <main>
          <Hero />
          <Ticker />
          <Conditions />
          <SpotsGrid />
          <SessionTracker />
          <Roadmap />
        </main>
      )}
      <Footer />
      <AuthModal />
      {flash && (
        <div className="fixed inset-x-4 bottom-5 z-[120] mx-auto max-w-md rounded-xl border border-foam/35 bg-deep/95 px-4 py-3 text-sm text-foam shadow-2xl backdrop-blur">
          {flash}
        </div>
      )}
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  )
}
