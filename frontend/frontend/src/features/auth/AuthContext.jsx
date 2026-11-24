import { createContext, useContext, useState } from 'react'
import { saveSession, getSavedUser, updateSavedUser, clearSession } from './authStorage'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser())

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
