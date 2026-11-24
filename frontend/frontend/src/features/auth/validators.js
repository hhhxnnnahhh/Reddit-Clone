function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidUsername(username) {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username)
}

export function validateEmail(email) {
  if (!email.trim()) {
    return 'Email is required'
  }
  if (!isValidEmail(email.trim())) {
    return 'Enter a valid email address'
  }
  return ''
}

export function validateLogin({ email, password }) {
  const errors = {}

  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  }

  if (!password) {
    errors.password = 'Password is required'
  }

  return errors
}

export function validateRegister({ email, username, password }) {
  const errors = {}

  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  }

  if (!username.trim()) {
    errors.username = 'Username is required'
  } else if (!isValidUsername(username.trim())) {
    errors.username = 'Use 3-20 letters, numbers or underscores'
  }

  if (!password) {
    errors.password = 'Password is required'
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters'
  }

  return errors
}
