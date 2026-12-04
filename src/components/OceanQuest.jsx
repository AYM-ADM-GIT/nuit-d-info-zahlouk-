import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'

const SEGMENTS = [
  { key: 'coins_10', label: '10 🪙', color: '#2ee6c5', prob: 28, icon: '🪙' },
  { key: 'coins_20', label: '20 🪙', color: '#38bdf8', prob: 20, icon: '🪙' },
  { key: 'coins_30', label: '30 🪙', color: '#fbbf24', prob: 14, icon: '🪙' },
  { key: 'coins_50', label: '50 🪙', color: '#f6e05e', prob: 10, icon: '🪙' },
  { key: 'coins_100', label: '100 🪙', color: '#f59e0b', prob: 6, icon: '💰' },
  { key: 'card_common', label: 'Carte commune', color: '#a78bfa', prob: 10, icon: '🃏' },
  { key: 'card_rare', label: 'Carte rare', color: '#f472b6', prob: 6, icon: '✨' },
  { key: 'eco_challenge', label: 'Défi éco', color: '#34d399', prob: 6, icon: '♻️' },
]

// Cumulative layout: each segment's arc is proportional to its probability.
function segmentLayout() {
  let start = 0
  return SEGMENTS.map((s) => {
    const angle = (s.prob / 100) * 360
    const center = start + angle / 2
    const offset = (360 - center + 360) % 360
    const item = { ...s, start, angle, center, offset }
    start += angle
    return item
  })
}

// Total probability must be 100%
function validateProbabilities() {
  const total = SEGMENTS.reduce((sum, s) => sum + s.prob, 0)
  if (total !== 100) {
    console.warn(`Ocean Quest wheel probabilities sum to ${total}%, expected 100%`)
  }
  return total
}
validateProbabilities()
const LAYOUT = segmentLayout()

function segmentIndexForKey(key) {
  const i = SEGMENTS.findIndex((s) => s.key === key)
  return i >= 0 ? i : 0
}

// SVG helpers (0° = top, clockwise)
const CX = 120
const CY = 120
const R = 108
const LABEL_R = 74

function pt(angleDeg, radius) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: CX + radius * Math.sin(rad),
    y: CY - radius * Math.cos(rad),
  }
}

function slicePath(startDeg, angleDeg) {
  const endDeg = startDeg + angleDeg
  const largeArc = angleDeg > 180 ? 1 : 0
  const p0 = pt(startDeg, R)
  const p1 = pt(endDeg, R)
  return `M ${CX} ${CY} L ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${R} ${R} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`
}

export default function OceanQuest({ embedded = false }) {
  const { user } = useAuth()
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [spinning, setSpinning] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [result, setResult] = useState(null)
  const [showResult, setShowResult] = useState(false)
  const [cards, setCards] = useState([])
  const [challenges, setChallenges] = useState([])
  const [jackpot, setJackpot] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [quiz, setQuiz] = useState(null)
  const [quizAnswers, setQuizAnswers] = useState([])
  const [quizResult, setQuizResult] = useState(null)
  const [recommendation, setRecommendation] = useState(null)
  const [aiFlag, setAiFlag] = useState(false)
  const [aiKeyConfigured, setAiKeyConfigured] = useState(false)
  const wheelRef = useRef(null)
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const loadAll = useCallback(async () => {
    if (!user) return
    setLoading(true)
    setError('')
    try {
      const [st, cd, ch, jp, tx] = await Promise.all([
        api.oceanStatus(),
        api.oceanCards(),
        api.oceanChallenges(),
        api.oceanJackpot(),
        api.oceanTransactions(),
      ])
      setStatus(st)
      setCards(cd.cards || [])
      setChallenges(ch.challenges || [])
      setJackpot(jp.jackpot)
      setTransactions(tx.transactions || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  const spin = async () => {
    if (spinning || !status || status.spins <= 0) return
    setSpinning(true)
    setShowResult(false)
    setResult(null)
    try {
      const data = await api.oceanSpin()
      const idx = segmentIndexForKey(data.reward.key)
      const seg = LAYOUT[idx]
      const target = 360 * 6 + seg.offset
      setRotation((r) => r + target)
      setTimeout(() => {
        setResult(data.reward)
        setShowResult(true)
        setStatus((s) => (s ? { ...s, coins: data.coins, spins: data.spins } : s))
        loadAll()
      }, 4200)
    } catch (err) {
      setError(err.message)
      setSpinning(false)
    } finally {
      setTimeout(() => setSpinning(false), 4200)
    }
  }

  const startChallenge = async (id) => {
    try {
      await api.oceanChallengeStart(id)
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const completeChallenge = async (id) => {
    try {
      const data = await api.oceanChallengeComplete(id)
      await loadAll()
      alert(`Défi complété ! +${data.reward} 🪙`)
    } catch (err) {
      setError(err.message)
    }
  }

  const loadQuiz = async () => {
    try {
      const data = await api.oceanQuiz()
      setQuiz(data.questions)
      setQuizAnswers([])
      setQuizResult(null)
      setAiFlag(data.ai)
      setAiKeyConfigured(data.aiKeyConfigured)
    } catch (err) {
      setError(err.message)
    }
  }

  const submitQuiz = async () => {
    if (!quiz) return
    let score = 0
    quiz.forEach((q, i) => {
      if (quizAnswers[i] === q.answer) score++
    })
    try {
      const data = await api.oceanQuizSubmit(score, quiz.length)
      setQuizResult({ score, total: quiz.length, reward: data.reward, coins: data.coins })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const loadRecommendation = async () => {
    try {
      const data = await api.oceanRecommend()
      setRecommendation(data.recommendation)
      setAiFlag(data.ai)
      setAiKeyConfigured(data.aiKeyConfigured)
    } catch (err) {
      setError(err.message)
    }
  }

  const rarityColor = (r) => {
    if (r === 'LEGENDARY') return 'text-yellow-300'
    if (r === 'EPIC') return 'text-purple-300'
    if (r === 'RARE') return 'text-pink-300'
    return 'text-white/70'
  }

  if (!user) {
    return (
      <div className="d-card p-6 text-center">
        <p className="text-white/60">Connecte-toi pour accéder à Ocean Quest.</p>
      </div>
    )
  }

  const duration = reducedMotion ? '0ms' : '4200ms'

  return (
    <div className="space-y-6">
      <div className="d-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="d-label">Ocean Quest</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Bienvenue, {user.name.split(' ')[0]}</h2>
            <p className="mt-1 text-xs text-white/45">
              Gamification océan : récompenses virtuelles, collection, défis et jackpot collectif.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-center">
              <p className="text-[10px] text-white/40 uppercase">Ocean Coins</p>
              <p className="font-display text-xl font-semibold text-yellow-300">{status?.coins ?? 0} 🪙</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-center">
              <p className="text-[10px] text-white/40 uppercase">Niveau</p>
              <p className="font-display text-xl font-semibold text-foam">{status?.level ?? 1}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-center">
              <p className="text-[10px] text-white/40 uppercase">Spins</p>
              <p className="font-display text-xl font-semibold text-pink-300">{status?.spins ?? 0}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-center">
              <p className="text-[10px] text-white/40 uppercase">Cartes</p>
              <p className="font-display text-xl font-semibold text-purple-300">{status?.cards ?? 0}</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-coral/30 bg-coral/10 px-4 py-3 text-sm text-coral">{error}</p>
      )}

      {/* Wheel */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Lucky Ocean Wheel</h3>
        <p className="mt-1 text-xs text-white/45">
          Probabilités : 10🪙 30% · 20🪙 25% · 30🪙 15% · 50🪙 12% · 100🪙 8% · Carte commune 15% · Carte rare 8% · Défi éco 7%
        </p>
        <div className="mt-4 flex flex-col items-center gap-4">
          <div className="relative">
            {/* Pointer */}
            <div className="absolute top-0 left-1/2 z-20 -translate-x-1/2 -translate-y-1">
              <div
                className="h-0 w-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-foam drop-shadow-lg"
              />
            </div>
            <div
              ref={wheelRef}
              className="relative h-64 w-64 rounded-full shadow-2xl"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: `transform ${duration} cubic-bezier(0.12, 0.8, 0.3, 1)`,
                willChange: 'transform',
              }}
            >
              <svg viewBox="0 0 240 240" className="h-full w-full" aria-label="Roue de la chance">
                <defs>
                  <radialGradient id="hub" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#0b1f2a" stopOpacity="1" />
                  </radialGradient>
                  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="2" result="b" />
                    <feMerge>
                      <feMergeNode in="b" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* Outer rim */}
                <circle cx={CX} cy={CY} r="118" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="4" />
                <circle cx={CX} cy={CY} r="112" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                {/* Segments */}
                {LAYOUT.map((s) => (
                  <g key={s.key}>
                    <path
                      d={slicePath(s.start, s.angle)}
                      fill={s.color}
                      stroke="rgba(0,0,0,0.25)"
                      strokeWidth="1"
                    />
                    {/* label */}
                    {s.angle >= 20 && (
                      <text
                        x={pt(s.center, LABEL_R).x}
                        y={pt(s.center, LABEL_R).y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={s.angle >= 40 ? 12 : 10}
                        fontWeight="700"
                        fill="#0b1f2a"
                        transform={`rotate(${s.center}, ${pt(s.center, LABEL_R).x}, ${pt(s.center, LABEL_R).y})`}
                      >
                        {s.icon}
                      </text>
                    )}
                    {s.angle >= 40 && (
                      <text
                        x={pt(s.center, LABEL_R - 16).x}
                        y={pt(s.center, LABEL_R - 16).y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="9"
                        fontWeight="600"
                        fill="#0b1f2a"
                        transform={`rotate(${s.center}, ${pt(s.center, LABEL_R - 16).x}, ${pt(s.center, LABEL_R - 16).y})`}
                      >
                        {s.label.replace(' 🪙', '')}
                      </text>
                    )}
                  </g>
                ))}
                {/* Hub */}
                <circle cx={CX} cy={CY} r="26" fill="url(#hub)" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                <text x={CX} y={CY + 1} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight="800" fill="#2ee6c5">
                  O
                </text>
              </svg>
            </div>
          </div>
          <button
            type="button"
            onClick={spin}
            disabled={spinning || (status?.spins ?? 0) <= 0}
            className="d-btn rounded-full px-8 py-3 text-sm disabled:opacity-50"
            aria-live="polite"
          >
            {spinning ? 'Rotation…' : `SPIN (${status?.spins ?? 0})`}
          </button>
        </div>
        {showResult && result && (
          <div className="mt-4 rounded-xl border border-foam/30 bg-foam/10 p-4 text-center" role="status">
            <p className="font-display text-lg font-semibold text-foam">Résultat : {result.label}</p>
            {result.card && <p className="mt-1 text-xs text-white/60">Carte obtenue : {result.card.name} ({result.card.rarity})</p>}
            {result.challenge && <p className="mt-1 text-xs text-white/60">Défi attribué : {result.challenge.title}</p>}
          </div>
        )}
      </div>

      {/* Cards */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Collection de cartes océan</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => (
            <div
              key={c.id}
              className={`rounded-xl border p-3 ${c.owned > 0 ? 'border-foam/30 bg-foam/5' : 'border-white/8 bg-white/[0.02] opacity-60'}`}
            >
              <div className="flex items-center justify-between">
                <p className={`font-display text-sm font-semibold ${rarityColor(c.rarity)}`}>{c.name}</p>
                <span className="text-[10px] text-white/40">{c.owned > 0 ? `x${c.owned}` : 'Non possédée'}</span>
              </div>
              <p className="mt-1 text-[10px] uppercase text-white/35">{c.rarity} · {c.category}</p>
              <p className="mt-2 text-xs text-white/60">{c.description}</p>
              <p className="mt-1 text-[11px] text-white/40 italic">💡 {c.fact}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Challenges */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Défis éco AI</h3>
        <div className="mt-3 space-y-3">
          {challenges.map((c) => (
            <div key={c.id} className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-semibold">{c.title}</p>
                  <p className="mt-0.5 text-xs text-white/55">{c.description}</p>
                  <p className="mt-1 text-[11px] text-white/40">
                    {c.difficulty} · {c.minutes} min · +{c.reward} 🪙
                  </p>
                  <p className="mt-1 text-[11px] text-white/35">Objectif : {c.objective}</p>
                </div>
                <div className="flex gap-2">
                  {c.status === 'available' && (
                    <button type="button" onClick={() => startChallenge(c.id)} className="d-btn-ghost rounded-lg px-3 py-1.5 text-xs">
                      Démarrer
                    </button>
                  )}
                  {c.status === 'active' && (
                    <button type="button" onClick={() => completeChallenge(c.id)} className="d-btn rounded-lg px-3 py-1.5 text-xs">
                      Valider
                    </button>
                  )}
                  {c.status === 'completed' && (
                    <span className="rounded-lg bg-foam/15 px-3 py-1.5 text-xs text-foam">Complété</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <button type="button" onClick={loadRecommendation} className="d-btn-ghost rounded-xl px-4 py-2 text-xs">
            Obtenir une recommandation {aiKeyConfigured ? '(IA)' : '(repli)'}
          </button>
          {recommendation && (
            <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.03] p-3">
              <p className="text-[10px] uppercase text-white/40">{aiFlag ? 'IA' : 'Algorithme de repli'} · {recommendation.difficulty}</p>
              <p className="font-display text-sm font-semibold">{recommendation.title}</p>
              <p className="mt-1 text-xs text-white/60">{recommendation.description}</p>
              <p className="mt-1 text-[11px] text-white/40">{recommendation.reason}</p>
            </div>
          )}
        </div>
      </div>

      {/* Jackpot */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Community Jackpot</h3>
        {jackpot && (
          <div className="mt-3">
            <p className="text-sm text-white/70">{jackpot.name}</p>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-gradient-to-r from-yellow-400 to-foam transition-all" style={{ width: `${Math.min(100, jackpot.percent)}%` }} />
            </div>
            <p className="mt-2 text-xs text-white/50">
              {jackpot.progress} / {jackpot.target} sessions · {jackpot.percent}% · {jackpot.remaining} restantes
            </p>
          </div>
        )}
      </div>

      {/* Quiz */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Quiz océan</h3>
        <p className="mt-1 text-xs text-white/45">{aiKeyConfigured ? 'Questions generees par IA si cle configuree.' : 'Questions de repli (pas IA configuree).'}</p>
        <div className="mt-3">
          {!quiz && (
            <button type="button" onClick={loadQuiz} className="d-btn rounded-xl px-4 py-2 text-xs">
              Lancer le quiz
            </button>
          )}
          {quiz && !quizResult && (
            <div className="space-y-4">
              {quiz.map((q, qi) => (
                <div key={qi} className="rounded-xl border border-white/8 bg-white/[0.03] p-3">
                  <p className="text-sm font-medium">{qi + 1}. {q.q}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oi) => (
                      <button
                        key={oi}
                        type="button"
                        onClick={() => setQuizAnswers((a) => { const n = [...a]; n[qi] = oi; return n })}
                        className={`rounded-lg border px-3 py-2 text-xs text-left transition ${quizAnswers[qi] === oi ? 'border-foam bg-foam/15 text-foam' : 'border-white/10 text-white/70 hover:border-white/30'}`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" onClick={submitQuiz} className="d-btn rounded-xl px-4 py-2 text-xs">
                Valider
              </button>
            </div>
          )}
          {quizResult && (
            <div className="rounded-xl border border-foam/30 bg-foam/10 p-4 text-center">
              <p className="font-display text-lg font-semibold text-foam">
                Score : {quizResult.score} / {quizResult.total}
              </p>
              <p className="mt-1 text-xs text-white/60">
                {quizResult.reward > 0 ? `+${quizResult.reward} 🪙 gagnés !` : 'Pas de récompense cette fois (60% minimum).'}
              </p>
              <button type="button" onClick={loadQuiz} className="d-btn-ghost mt-3 rounded-xl px-4 py-2 text-xs">
                Rejouer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transactions */}
      <div className="d-card p-4 sm:p-6">
        <h3 className="font-display text-lg font-semibold">Historique des transactions</h3>
        <ul className="mt-3 space-y-1">
          {transactions.length === 0 && <li className="text-xs text-white/40">Aucune transaction.</li>}
          {transactions.map((t, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2 text-xs">
              <span className="text-white/65">{t.reason}</span>
              <span className={t.amount >= 0 ? 'text-foam' : 'text-coral'}>
                {t.amount >= 0 ? '+' : ''}{t.amount} 🪙
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
