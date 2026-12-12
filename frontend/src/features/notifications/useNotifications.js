import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import api from '../../shared/api'
import { useAuth } from '../auth/AuthContext'

// Loads the logged-in user's notifications from the backend.
// It loads again every time the page changes, so the bell dot stays up to date.
export function useNotifications() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [notifications, setNotifications] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    async function load() {
      try {
        const res = await api.get('/notifications')
        setNotifications(res.data.notifications)
        setError('')
      } catch {
        setError('Could not load notifications.')
      }
    }
    load()
  }, [user, pathname])

  // With an id: mark one notification as read. Without an id: mark all as read.
  async function markRead(id) {
    try {
      await api.post(id ? `/notifications/${id}/read` : '/notifications/read-all')
      setNotifications((list) => list.map((item) => (!id || item.id === id ? { ...item, read: true } : item)))
    } catch {
      setError('Could not mark as read.')
    }
  }

  return { notifications: user ? notifications : [], error, markRead }
}
