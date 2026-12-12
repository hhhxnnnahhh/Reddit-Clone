import { createContext, useContext, useEffect, useState } from 'react'
import api from '../../shared/api'
import { saveSession, getSavedUser, updateSavedUser, clearSession } from './authStorage'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser())

  // When the site opens, ask the database for the latest user data
  // (name, bio, avatar, interests). If the token is no longer valid, log out.
  useEffect(() => {
    if (!localStorage.getItem('token')) return

    async function loadUser() {
      try {
        const res = await api.get('/me')
        updateSavedUser(res.data.user)
        setUser(res.data.user)
      } catch (err) {
        if (err.response?.status === 401) {
          clearSession()
          setUser(null)
        }
      }
    }
    loadUser()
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
