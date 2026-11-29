import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../../shared/api'
import AuthCard from './AuthCard'
import { useAuth } from './AuthContext'
import { interests, MIN_INTERESTS } from './interests'

function InterestsPage() {
  const [selected, setSelected] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { updateUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  function toggleInterest(topic) {
    setSelected((current) =>
      current.includes(topic) ? current.filter((t) => t !== topic) : [...current, topic]
    )
  }

  async function handleContinue() {
    setLoading(true)
    setError('')
    try {
      const response = await api.post('/me/interests', { interests: selected })
      updateUser(response.data.user)
      navigate(location.state?.from || '/')
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      wide
      title="Interests"
      subtitle={`Pick at least ${MIN_INTERESTS} topics to personalize your home feed.`}
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {interests.map((topic) => (
          <button
            key={topic}
            type="button"
            onClick={() => toggleInterest(topic)}
            className={`rounded-full border px-4 py-2 text-sm font-medium ${
              selected.includes(topic)
                ? 'border-primary bg-primary text-white'
                : 'border-border hover:bg-surface-hover'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">{error}</p>
      )}

      <div className="flex items-center justify-between">
        <Link to={location.state?.from || '/'} className="text-sm font-bold text-link">
          Skip
        </Link>
        <button
          onClick={handleContinue}
          disabled={selected.length < MIN_INTERESTS || loading}
          className="rounded-full bg-primary px-8 py-2 font-bold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {loading ? 'Saving...' : `Continue (${selected.length})`}
        </button>
      </div>
    </AuthCard>
  )
}

export default InterestsPage
