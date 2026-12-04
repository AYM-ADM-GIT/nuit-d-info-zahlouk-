// Client de l'API zahlouk (PHP + MySQL).
const BASE = import.meta.env.VITE_API_URL || '/api'
const OFFLINE_MESSAGE = 'Service momentanément indisponible. Réessaie dans un instant.'
const TOKEN_KEY = 'zahlouk:token'

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* stockage indisponible */
  }
}

async function request(route, { method = 'GET', body, params, raw = false } = {}) {
  const query = new URLSearchParams({ route, ...(params || {}) })
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${BASE}/index.php?${query.toString()}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }

  if (raw) {
    if (!res.ok) throw new Error('Export indisponible pour ce compte.')
    return res.blob()
  }

  const text = await res.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(OFFLINE_MESSAGE)
  }
  if (!res.ok) throw new Error(data.error || OFFLINE_MESSAGE)
  return data
}

export const api = {
  getToken,
  setToken,
  health: () => request('health'),
  register: (payload) => request('register', { method: 'POST', body: payload }),
  login: (payload) => request('login', { method: 'POST', body: payload }),
  logout: () => request('logout', { method: 'POST' }),
  me: () => request('me'),
  updateProfile: (payload) => request('profile', { method: 'POST', body: payload }),
  listSessions: (scope) => request('sessions', { params: scope ? { scope } : undefined }),
  spotStats: () => request('spots'),
  spotReports: (name) => request('spot', { params: { name } }),
  createSession: (payload) => request('sessions', { method: 'POST', body: payload }),
  deleteSession: (id) => request('sessions', { method: 'DELETE', params: { id } }),
  stats: () => request('stats'),
  exportCsv: () => request('export', { raw: true }),
  oceanStatus: () => request('ocean/status'),
  oceanTransactions: () => request('ocean/transactions'),
  oceanCards: () => request('ocean/cards'),
  oceanChallenges: () => request('ocean/challenges'),
  oceanChallengeStart: (id) => request('ocean/challenges/start', { method: 'POST', body: { challengeId: id } }),
  oceanChallengeComplete: (id) => request('ocean/challenges/complete', { method: 'POST', body: { challengeId: id } }),
  oceanSpin: () => request('ocean/spin', { method: 'POST' }),
  oceanJackpot: () => request('ocean/jackpot'),
  oceanQuiz: () => request('ocean/quiz'),
  oceanQuizSubmit: (score, total) => request('ocean/quiz/submit', { method: 'POST', body: { score, total } }),
  oceanRecommend: () => request('ocean/ai/recommend', { method: 'POST' }),
}
