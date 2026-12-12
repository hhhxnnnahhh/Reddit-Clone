import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api from './api'
import { useAuth } from '../features/auth/AuthContext'

// Loads the logged-in user's karma and activity counts from GET /api/me/stats.
// Returns null while loading or when nobody is logged in.
// It loads again when the page changes, so karma updates after you vote or post.
export function useMyStats() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!user) return

    async function load() {
      try {
        const res = await api.get('/me/stats')
        setStats(res.data.stats)
      } catch {
        setStats(null)
      }
    }
    load()
  }, [user, pathname])

  return user ? stats : null
}
