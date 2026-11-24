import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../shared/api'
import Avatar from '../../shared/Avatar'
import FormField from '../auth/FormField'
import { useAuth } from '../auth/AuthContext'
import { validateProfile } from './validators'

function EditProfilePage() {
  const [user, setUser] = useState(null)
  const [values, setValues] = useState({ displayName: '', bio: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const { updateUser } = useAuth()

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await api.get('/me')
        setUser(response.data.user)
        setValues({
          displayName: response.data.user.displayName,
          bio: response.data.user.bio,
        })
      } catch {
        setServerError('Could not load your profile.')
      }
    }
    loadUser()
  }, [])

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value })
    setMessage('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')
    setMessage('')

    const newErrors = validateProfile(values)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setLoading(true)
    try {
      const response = await api.patch('/me', values)
      setUser(response.data.user)
      updateUser(response.data.user)
      setMessage('Profile updated')
    } catch (error) {
      const data = error.response?.data
      if (data?.errors) {
        setErrors(data.errors)
      }
      setServerError(data?.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="rounded border border-border bg-surface p-4">
        {serverError || 'Loading...'}
      </div>
    )
  }

  return (
    <div className="rounded border border-border bg-surface p-6">
      <Link to="/settings" className="text-sm font-bold text-link">
        ← Settings
      </Link>
      <h1 className="mb-4 mt-2 text-2xl font-bold">Edit profile</h1>

      <div className="mb-6 flex items-center gap-4">
        <Avatar user={user} size={64} />
        <div>
          <p className="font-bold">u/{user.username}</p>
          <Link to="/avatar" className="text-sm font-bold text-link">
            Change avatar
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="max-w-md">
        <FormField
          label="Display name"
          name="displayName"
          value={values.displayName}
          onChange={handleChange}
          error={errors.displayName}
        />

        <div className="mb-4">
          <label htmlFor="bio" className="mb-1 block text-sm font-medium">
            Bio
          </label>
          <textarea
            id="bio"
            name="bio"
            rows="4"
            value={values.bio}
            onChange={handleChange}
            className={`w-full rounded-2xl border bg-page px-4 py-3 text-sm text-text outline-none focus:border-link ${
              errors.bio ? 'border-primary' : 'border-border'
            }`}
          />
          <p className="mt-1 text-xs text-muted">{values.bio.length}/200</p>
          {errors.bio && <p className="mt-1 text-xs text-primary">{errors.bio}</p>}
        </div>

        {serverError && (
          <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">
            {serverError}
          </p>
        )}
        {message && <p className="mb-4 text-sm font-bold text-link">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-primary px-8 py-2 font-bold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {loading ? 'Saving...' : 'Save'}
        </button>
      </form>
    </div>
  )
}

export default EditProfilePage
