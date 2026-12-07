import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../../shared/api'
import AuthCard from './AuthCard'
import FormField from './FormField'
import { validateLogin } from './validators'
import { useAuth } from './AuthContext'

function LoginPage() {
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')

    const newErrors = validateLogin(values)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setLoading(true)
    try {
      const response = await api.post('/auth/login', {
        email: values.email.trim(),
        password: values.password,
      })
      login(response.data.token, response.data.user)
      navigate(location.state?.from || '/')
    } catch (error) {
      setServerError(error.response?.data?.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard title="Log In" subtitle="Welcome back to Reddit.">
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        {serverError && (
          <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">
            {serverError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-primary py-3 text-base font-bold text-white hover:bg-primary-hover disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Log In'}
        </button>
      </form>

      <p className="mt-4 text-sm text-muted">
        New to Reddit?{' '}
        <Link to="/register" state={location.state} className="font-bold text-link">
          Sign Up
        </Link>
      </p>
    </AuthCard>
  )
}

export default LoginPage
