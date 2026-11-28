import { http, HttpResponse } from 'msw'
import { users, publicUser, saveUsers } from '../db'
import { mockUsers } from '../../data/mockUsers'

function makeResponse(user) {
  return {
    token: `fake-token-${user.id}`,
    user: publicUser(user),
  }
}

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    const { email, password } = await request.json()
    const user = users.find((u) => u.email === email && u.password === password)

    if (!user) {
      return HttpResponse.json({ message: 'Incorrect email or password' }, { status: 401 })
    }
    return HttpResponse.json(makeResponse(user))
  }),

  http.post('/api/auth/register', async ({ request }) => {
    const { email, username, password } = await request.json()
    const errors = {}

    if (users.some((u) => u.email === email)) {
      errors.email = 'This email is already registered'
    }
    if ([...users, ...mockUsers].some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      errors.username = 'This username is taken'
    }
    if (Object.keys(errors).length > 0) {
      return HttpResponse.json({ message: 'Could not create account', errors }, { status: 409 })
    }

    const newUser = {
      id: users.length + 1,
      username,
      email,
      password,
      displayName: username,
      bio: '',
      avatarUrl: null,
      interests: [],
    }
    users.push(newUser)
    saveUsers()
    return HttpResponse.json(makeResponse(newUser), { status: 201 })
  }),
]
