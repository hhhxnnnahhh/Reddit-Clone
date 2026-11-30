// Fake database shared by the mock handlers. It is saved in localStorage so it survives a refresh.
const seedUsers = [
  {
    id: 1,
    username: 'demo_user',
    email: 'demo@example.com',
    password: 'password123',
    displayName: 'Demo User',
    bio: '',
    avatarUrl: null,
    interests: [],
    postKarma: 0,
    commentKarma: 0,
  },
]

const savedUsers = localStorage.getItem('mockUsers')

export const users = savedUsers ? JSON.parse(savedUsers) : seedUsers

export function saveUsers() {
  localStorage.setItem('mockUsers', JSON.stringify(users))
}

export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    interests: user.interests,
    postKarma: user.postKarma ?? 0,
    commentKarma: user.commentKarma ?? 0,
  }
}

export function totalKarma(user) {
  return (user.postKarma ?? 0) + (user.commentKarma ?? 0)
}

export function listMockProfiles() {
  const saved = localStorage.getItem('mockUsers')
  const entries = saved ? JSON.parse(saved) : seedUsers
  return entries.map(({ id, username, displayName, bio, avatarUrl, postKarma, commentKarma }) => ({
    id: `me-${id}`,
    username,
    displayName: displayName || username,
    bio,
    avatar: avatarUrl,
    karma: totalKarma({ postKarma, commentKarma }),
    cakeDay: 'Just joined',
  }))
}
