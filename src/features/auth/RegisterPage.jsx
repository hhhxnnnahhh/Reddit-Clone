import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../../shared/api'
import AuthCard from './AuthCard'
import FormField from './FormField'
import { validateEmail, validateRegister } from './validators'
import { useAuth } from './AuthContext'

function RegisterPage() {
  const [step, setStep] = useState(1)
  const [values, setValues] = useState({ email: '', username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value })
  }

  function handleContinue(e) {
    e.preventDefault()
    const emailError = validateEmail(values.email)
    setErrors(emailError ? { email: emailError } : {})
    if (!emailError) {
      setStep(2)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')

    const newErrors = validateRegister(values)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setLoading(true)
    try {
      const response = await api.post('/auth/register', {
        email: values.email.trim(),
        username: values.username.trim(),
        password: values.password,
      })
      login(response.data.token, response.data.user)
      navigate('/onboarding/interests', { state: location.state })
    } catch (error) {
      const data = error.response?.data
      if (data?.errors) {
        setErrors(data.errors)
        if (data.errors.email) {
          setStep(1)
        }
      }
      setServerError(data?.message || 'Something went wrong. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCard
      title={step === 1 ? 'Sign Up' : 'Create your username and password'}
      subtitle={
        step === 1
          ? 'Join Reddit and find your community.'
          : "Your username is how other people see you. You can't change it later."
      }
    >
      {step === 1 ? (
        <form onSubmit={handleContinue} noValidate>
          <FormField
            label="Email"
            name="email"
            type="email"
            value={values.email}
            onChange={handleChange}
            error={errors.email}
          />
          {serverError && (
            <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">
              {serverError}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-full bg-primary py-3 text-base font-bold text-white hover:bg-primary-hover"
          >
            Continue
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <p className="mb-4 text-sm text-muted">
            {values.email}{' '}
            <button
              type="button"
              onClick={() => setStep(1)}
              className="font-bold text-link"
            >
              Change
            </button>
          </p>
          <FormField
            label="Username"
            name="username"
            value={values.username}
            onChange={handleChange}
            error={errors.username}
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
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
      )}

      <p className="mt-4 text-sm text-muted">
        Already a redditor?{' '}
        <Link to="/login" state={location.state} className="font-bold text-link">
          Log In
        </Link>
      </p>
    </AuthCard>
  )
}

export default RegisterPage
