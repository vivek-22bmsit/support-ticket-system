import { useEffect, useMemo, useState } from 'react'
import api from '../lib/api'
import { AuthContext } from './auth'

const TOKEN_KEY = 'support-ticket-token'
const USER_KEY = 'support-ticket-user'

function readUser() {
  if (!localStorage.getItem(TOKEN_KEY)) {
    localStorage.removeItem(USER_KEY)
    return null
  }
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  useEffect(() => {
    function handleExpiredSession() {
      setUser(null)
    }
    window.addEventListener('support-ticket-session-expired', handleExpiredSession)
    return () => window.removeEventListener('support-ticket-session-expired', handleExpiredSession)
  }, [])

  async function authenticate(path, credentials) {
    const { data } = await api.post(path, credentials)
    const token = data.token || data.accessToken || data.access_token
    const nextUser = data.user || data
    if (!token) throw new Error('The server did not return an authentication token.')
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
    setUser(nextUser)
    return nextUser
  }

  async function logout() {
    let logoutError
    try {
      await api.post('/auth/logout')
    } catch (error) {
      logoutError = error
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      setUser(null)
    }
    if (logoutError) throw logoutError
  }

  const value = useMemo(() => ({
    user,
    isAdmin: ['admin', 'administrator'].includes(String(user?.role || '').toLowerCase()),
    login: (credentials) => authenticate('/auth/login', credentials),
    register: (details) => authenticate('/auth/register', details),
    logout,
  }), [user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
