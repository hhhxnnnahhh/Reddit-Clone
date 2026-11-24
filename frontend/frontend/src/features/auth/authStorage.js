export function saveSession(token, user) {
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function updateSavedUser(user) {
  localStorage.setItem('user', JSON.stringify(user))
}

export function getSavedUser() {
  const user = localStorage.getItem('user')
  return user ? JSON.parse(user) : null
}

export function clearSession() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}
