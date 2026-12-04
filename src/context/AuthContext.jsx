import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, getToken } from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [authMode, setAuthMode] = useState(null) // 'login' | 'register' | null

  useEffect(() => {
    let alive = true
    if (!getToken()) {
      setReady(true)
      return
    }
    api
      .me()
      .then((data) => {
        if (alive) setUser(data.user)
      })
      .catch(() => api.setToken(''))
      .finally(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password })
    api.setToken(data.token)
    setUser(data.user)
    setAuthMode(null)
    window.dispatchEvent(new Event('zahlouk:auth'))
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await api.register(payload)
    api.setToken(data.token)
    setUser(data.user)
    setAuthMode(null)
    window.dispatchEvent(new Event('zahlouk:auth'))
    return data.user
  }, [])

  const updateProfile = useCallback(async (payload) => {
    const data = await api.updateProfile(payload)
    setUser(data.user)
    return data.user
  }, [])

  const closeAuth = useCallback(() => {
    setAuthMode(null)
    window.dispatchEvent(new Event('zahlouk:auth-closed'))
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.logout()
    } catch {
      /* le jeton local est retiré de toute façon */
    }
    api.setToken('')
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      authMode,
      openAuth: (mode = 'login') => setAuthMode(mode),
      closeAuth,
      login,
      register,
      updateProfile,
      logout,
      isAdmin: user?.role === 'surfrider',
    }),
    [user, ready, authMode, closeAuth, login, register, updateProfile, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
