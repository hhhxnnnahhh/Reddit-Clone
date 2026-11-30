import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import api from '../../shared/api'
import AuthCard from './AuthCard'
import FormField from './FormField'
import { validateEmail, validateRegister } from './validators'
import { useAuth } from './AuthContext'

function CaptchaBox({ verified, onVerify }) {
  const [checking, setChecking] = useState(false)

  function handleClick() {
    if (verified || checking) return
    setChecking(true)
    setTimeout(() => {
      setChecking(false)
      onVerify()
    }, 1400)
  }

  return (
    <div className="mb-4 flex items-center justify-between rounded border border-border bg-surface px-4 py-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleClick}
          aria-label="I am not a robot"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 transition-colors ${
            verified
              ? 'border-[#1a73e8] bg-[#1a73e8]'
              : checking
              ? 'border-border bg-surface-hover'
              : 'border-border hover:border-link'
          }`}
        >
          {verified && <Check size={14} strokeWidth={3} className="text-white" />}
          {checking && (
            <span className="block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-link" />
          )}
        </button>
        <span className="text-sm text-text">I&apos;m not a robot</span>
      </div>
      <div className="flex flex-col items-end">
        <div className="mb-0.5 flex gap-0.5">
          {[...Array(9)].map((_, i) => (
            <span
              key={i}
              className="block h-1.5 w-1.5 rounded-sm"
              style={{ backgroundColor: `hsl(${i * 40}, 60%, ${40 + i * 5}%)` }}
            />
          ))}
        </div>
        <span className="text-[9px] font-medium text-muted">reCAPTCHA</span>
        <span className="text-[8px] text-muted">Privacy · Terms</span>
      </div>
    </div>
  )
}

function RegisterPage() {
  const [step, setStep] = useState(1)
  const [values, setValues] = useState({ email: '', username: '', password: '' })
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [loading, setLoading] = useState(false)
  const [captchaVerified, setCaptchaVerified] = useState(false)
  const navigate = useNavigate()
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
    if (!captchaVerified) return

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
      navigate('/onboarding/interests')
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
              onClick={() => { setStep(1); setCaptchaVerified(false) }}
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

          <CaptchaBox verified={captchaVerified} onVerify={() => setCaptchaVerified(true)} />

          {serverError && (
            <p className="mb-4 rounded border border-primary p-2 text-sm text-primary">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !captchaVerified}
            className="w-full rounded-full bg-primary py-3 text-base font-bold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
      )}

      <p className="mt-4 text-sm text-muted">
        Already a redditor?{' '}
        <Link to="/login" className="font-bold text-link">
          Log In
        </Link>
      </p>
    </AuthCard>
  )
}

export default RegisterPage
