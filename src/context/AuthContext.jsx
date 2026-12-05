import { useCallback, useEffect, useMemo, useState } from 'react'
import { getStoredSessionToken, storeSessionToken, clearStoredSessionToken } from '../lib/auth-session'
import { invokeApi } from '../lib/api'
import { AuthContext } from './auth-context'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const handleSessionExpired = () => {
      setSession(null)
      setError('Your session has expired. Please log in again.')
      setLoading(false)
    }

    window.addEventListener('mini-erp:session-expired', handleSessionExpired)

    const token = getStoredSessionToken()
    if (!token) {
      setLoading(false)
      return () => {
        active = false
        window.removeEventListener('mini-erp:session-expired', handleSessionExpired)
      }
    }

    invokeApi('/store', { action: 'session' }, token)
      .then(({ user }) => {
        if (!active) return
        setSession({ token, user })
        setError('')
      })
      .catch((sessionError) => {
        if (!active) return
        setError(sessionError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
      window.removeEventListener('mini-erp:session-expired', handleSessionExpired)
    }
  }, [])

  const acceptSession = useCallback((nextSession) => {
    if (!nextSession?.token || !nextSession.user) {
      throw new Error('The server returned an invalid session')
    }
    storeSessionToken(nextSession.token)
    setSession(nextSession)
    setError('')
  }, [])

  const logout = useCallback(async () => {
    try {
      if (session?.token) {
        await invokeApi('/store', { action: 'logout' }, session.token)
      }
      clearStoredSessionToken()
      setSession(null)
      setError('')
      return ''
    } catch (signOutError) {
      setError(signOutError.message)
      return signOutError.message
    }
  }, [session])

  const updateProfile = useCallback(async (displayName) => {
    try {
      if (!session?.token) throw new Error('Please log in again')
      const { user } = await invokeApi(
        '/store',
        { action: 'update_profile', display_name: displayName.trim() },
        session.token,
      )
      setSession((current) => current ? { ...current, user } : current)
      setError('')
      return ''
    } catch (updateError) {
      setError(updateError.message)
      return updateError.message
    }
  }, [session])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      error,
      acceptSession,
      logout,
      updateProfile,
    }),
    [session, loading, error, acceptSession, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
