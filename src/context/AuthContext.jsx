import { useCallback, useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'
import { AuthContext } from './auth-context'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) return undefined

    let active = true
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setError('')
      setLoading(false)
    })

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return
      if (sessionError) setError(sessionError.message)
      setSession(data.session)
      setLoading(false)
    }).catch((sessionError) => {
      if (!active) return
      setError(sessionError.message)
      setLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) throw signOutError
      return ''
    } catch (signOutError) {
      setError(signOutError.message)
      return signOutError.message
    }
  }, [])

  const updateProfile = useCallback(async (displayName) => {
    try {
      const { data, error: updateError } = await supabase.auth.updateUser({
        data: { display_name: displayName.trim() },
      })
      if (updateError) throw updateError
      setSession((current) => current ? { ...current, user: data.user } : current)
      setError('')
      return ''
    } catch (updateError) {
      setError(updateError.message)
      return updateError.message
    }
  }, [])

  const value = useMemo(
    () => ({ session, user: session?.user ?? null, loading, error, logout, updateProfile }),
    [session, loading, error, logout, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
