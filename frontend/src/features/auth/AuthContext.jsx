import { createContext, useContext, useEffect, useState } from 'react'
import { saveSession, getSavedUser, updateSavedUser, clearSession } from './authStorage'
import api from '../../shared/api'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token')
    if (!token || !token.includes('.')) {
      clearSession()
      return null
    }
    return getSavedUser()
  })

  // When the site opens, ask the database for the latest user data.
  // If the token is missing or invalid, clear the session.
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token || !token.includes('.')) return
    api.get('/me')
      .then(({ data }) => {
        if (data?.user) {
          updateSavedUser(data.user)
          setUser(data.user)
        }
      })
      .catch((err) => {
        if (err.response?.status === 401) {
          clearSession()
          setUser(null)
        }
      })
  }, [])

  function login(token, loggedInUser) {
    saveSession(token, loggedInUser)
    setUser(loggedInUser)
  }

  function logout() {
    clearSession()
    setUser(null)
  }

  function updateUser(newUser) {
    updateSavedUser(newUser)
    setUser(newUser)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
