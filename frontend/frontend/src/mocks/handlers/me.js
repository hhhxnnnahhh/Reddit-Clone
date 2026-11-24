import { http, HttpResponse } from 'msw'
import { users, publicUser, saveUsers } from '../db'

const MAX_AVATAR_SIZE = 1024 * 1024

function getCurrentUser(request) {
  const header = request.headers.get('Authorization') || ''
  const token = header.replace('Bearer ', '')
  const id = Number(token.replace('fake-token-', ''))
  return users.find((u) => u.id === id)
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(file)
  })
}

export const meHandlers = [
  http.get('/api/me', ({ request }) => {
    const user = getCurrentUser(request)
    if (!user) {
      return HttpResponse.json({ message: 'Not logged in' }, { status: 401 })
    }
    return HttpResponse.json({ user: publicUser(user) })
  }),

  http.patch('/api/me', async ({ request }) => {
    const user = getCurrentUser(request)
    if (!user) {
      return HttpResponse.json({ message: 'Not logged in' }, { status: 401 })
    }

    const { displayName, bio } = await request.json()
    const errors = {}
    if (displayName.length > 30) {
      errors.displayName = 'Display name must be 30 characters or less'
    }
    if (bio.length > 200) {
      errors.bio = 'Bio must be 200 characters or less'
    }
    if (Object.keys(errors).length > 0) {
      return HttpResponse.json({ message: 'Could not update profile', errors }, { status: 400 })
    }

    user.displayName = displayName
    user.bio = bio
    saveUsers()
    return HttpResponse.json({ user: publicUser(user) })
  }),

  http.post('/api/me/interests', async ({ request }) => {
    const user = getCurrentUser(request)
    if (!user) {
      return HttpResponse.json({ message: 'Not logged in' }, { status: 401 })
    }

    const { interests } = await request.json()
    if (!Array.isArray(interests) || interests.length < 3) {
      return HttpResponse.json({ message: 'Pick at least 3 interests' }, { status: 400 })
    }

    user.interests = interests
    saveUsers()
    return HttpResponse.json({ user: publicUser(user) })
  }),

  http.post('/api/me/avatar', async ({ request }) => {
    const user = getCurrentUser(request)
    if (!user) {
      return HttpResponse.json({ message: 'Not logged in' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('avatar')
    if (!file || !file.type.startsWith('image/')) {
      return HttpResponse.json({ message: 'Please upload an image file' }, { status: 400 })
    }
    if (file.size > MAX_AVATAR_SIZE) {
      return HttpResponse.json({ message: 'Image must be 1MB or smaller' }, { status: 400 })
    }

    user.avatarUrl = await fileToDataUrl(file)
    saveUsers()
    return HttpResponse.json({ user: publicUser(user) })
  }),
]
