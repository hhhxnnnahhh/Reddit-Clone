import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useTrophies } from './trophies'

function TrophyToast() {
  const { user } = useAuth()
  const trophies = useTrophies()
  const [toast, setToast] = useState(null)

  // Compare earned trophies with the ones we already showed this user.
  useEffect(() => {
    // Wait until the stats come back from the backend.
    if (!user || trophies.length === 0) return
    const key = `trophiesSeen:${user.id}`
    const earned = trophies.filter((trophy) => trophy.earned)

    let seen = null
    try {
      seen = JSON.parse(localStorage.getItem(key))
    } catch {
      seen = null
    }

    // First visit: remember what is already earned, without showing a toast.
    if (!Array.isArray(seen)) {
      localStorage.setItem(key, JSON.stringify(earned.map((trophy) => trophy.id)))
      return
    }

    const fresh = earned.filter((trophy) => !seen.includes(trophy.id))
    if (fresh.length > 0) {
      localStorage.setItem(key, JSON.stringify([...seen, ...fresh.map((trophy) => trophy.id)]))
      setToast({ name: fresh[0].name, more: fresh.length - 1 })
    }
  }, [trophies, user])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  if (!toast || !user) return null

  return (
    <Link
      to={`/user/${user.username}`}
      className="fixed bottom-4 right-4 z-30 flex items-center gap-3 rounded-lg border border-primary bg-surface px-4 py-3 shadow-lg"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white">
        <Trophy size={20} />
      </span>
      <span>
        <span className="block text-xs font-bold uppercase text-muted">Trophy unlocked</span>
        <span className="block font-bold">
          {toast.name}
          {toast.more > 0 && ` and ${toast.more} more`}
        </span>
      </span>
    </Link>
  )
}

export default TrophyToast
