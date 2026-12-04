import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'

const PUBLIC_LINKS = [
  { label: 'Conditions', href: '#conditions' },
  { label: 'Carte', href: '#map' },
  { label: 'Spots', href: '#spots' },
  { label: 'Rapport', href: '#session' },
]

const MEMBER_LINKS = [
  { label: 'Tableau de bord', href: '#dashboard' },
  { label: 'Ocean Quest', href: '#quest' },
  { label: 'Conditions', href: '#conditions' },
  { label: 'Carte', href: '#map' },
  { label: 'Spots & rapports', href: '#spots' },
  { label: 'Nouveau rapport', href: '#session' },
]

const logoutHref = () => {
  const hash = window.location.hash.replace('#', '')
  if (hash === 'dashboard' || hash === 'profil') window.location.hash = '#top'
}

export default function Navbar() {
  const { user, isAdmin, openAuth, logout } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = [
    ...(user ? MEMBER_LINKS : PUBLIC_LINKS),
    ...(isAdmin ? [{ label: 'Surfrider', href: '#surfrider' }] : []),
  ]
  const initial = user?.name?.trim()?.[0]?.toUpperCase() ?? ''

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled ? 'border-b border-white/10 bg-abyss/80 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8 sm:py-4">
        <a href={user ? '#dashboard' : '#top'} className="group flex shrink-0 items-center gap-2.5 sm:gap-3">
          <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-foam/25 to-aqua/10 ring-1 ring-foam/30 sm:h-10 sm:w-10">
            <svg viewBox="0 0 32 32" className="h-5 w-5 sm:h-6 sm:w-6">
              <path d="M3 20c3 0 3-4 6-4s3 4 6 4 3-4 6-4 3 4 8 4v6H3z" fill="#2ee6c5" opacity="0.9" />
              <circle cx="23" cy="10" r="4" fill="#ffb266" />
            </svg>
            <span className="absolute inset-0 rounded-xl ring-1 ring-foam/0 transition group-hover:ring-foam/40" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight lowercase sm:text-lg">
            zahl<span className="text-foam">ouk</span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className="rounded-full px-3.5 py-2 text-sm text-white/65 transition hover:bg-white/5 hover:text-white"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <a
                href="#dashboard"
                className="hidden items-center gap-2 rounded-full border border-foam/30 bg-foam/10 py-1.5 pr-3 pl-1.5 text-xs font-medium text-foam sm:flex"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-foam text-[11px] font-bold text-abyss">
                  {initial}
                </span>
                {user.name}
              </a>
              <button
                type="button"
                onClick={() => {
                  logoutHref()
                  logout()
                }}
                className="hidden rounded-full border border-white/12 px-3 py-2 text-xs text-white/60 transition hover:border-coral/40 hover:text-coral sm:block"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => openAuth('login')}
              className="hidden rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white/85 transition hover:border-foam/40 hover:bg-white/10 sm:block"
            >
              Connexion
            </button>
          )}

          <a
            href={user ? '#session' : '#conditions'}
            className="hidden rounded-full bg-foam px-4 py-2 text-sm font-semibold text-abyss transition hover:bg-foam/85 lg:block"
          >
            {user ? 'Nouveau rapport' : 'Voir les conditions'}
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 sm:h-10 sm:w-10 md:hidden"
          >
            <span className="text-base leading-none sm:text-lg">{open ? '✕' : '☰'}</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-abyss/95 px-4 pb-5 backdrop-blur-xl md:hidden">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-3 text-sm text-white/75 hover:bg-white/5"
            >
              {l.label}
            </a>
          ))}

          <div className="mt-3 border-t border-white/10 pt-3">
            {user ? (
              <div className="space-y-2">
                <p className="px-2 text-xs text-white/45">
                  Connecté · {user.name} {isAdmin && '(Surfrider)'}
                </p>
                <a
                  href="#profil"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg border border-white/10 px-3 py-2.5 text-center text-sm text-white/80"
                >
                  Mes infos
                </a>
                <button
                  type="button"
                  onClick={() => {
                    logoutHref()
                    logout()
                    setOpen(false)
                  }}
                  className="w-full rounded-lg border border-white/10 py-2.5 text-sm text-white/70"
                >
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    openAuth('login')
                    setOpen(false)
                  }}
                  className="rounded-lg border border-white/15 py-2.5 text-sm text-white/80"
                >
                  Connexion
                </button>
                <button
                  type="button"
                  onClick={() => {
                    openAuth('register')
                    setOpen(false)
                  }}
                  className="rounded-lg bg-foam py-2.5 text-sm font-semibold text-abyss"
                >
                  Créer un compte
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
