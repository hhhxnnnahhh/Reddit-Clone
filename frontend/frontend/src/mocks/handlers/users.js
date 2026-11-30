import { http, HttpResponse } from 'msw'
import { users, totalKarma } from '../db'

// Stats for mock data users (from mockUsers.js data)
const mockUserStats = {
  user1: { followersCount: 48, postKarma: 820, commentKarma: 430, contributions: 92, cakeDay: 'Sep 2025' },
  user2: { followersCount: 134, postKarma: 2100, commentKarma: 1300, contributions: 310, cakeDay: 'Jan 2024' },
  user3: { followersCount: 7, postKarma: 310, commentKarma: 250, contributions: 45, cakeDay: 'Mar 2026' },
}

export const userHandlers = [
  http.get('/api/users/:id/stats', ({ params, request }) => {
    const { id } = params

    // Auth user (numeric id from MSW db)
    const authUser = users.find((u) => String(u.id) === String(id))
    if (authUser) {
      return HttpResponse.json({
        followersCount: 0,
        postKarma: authUser.postKarma ?? 0,
        commentKarma: authUser.commentKarma ?? 0,
        karma: totalKarma(authUser),
        contributions: 0,
        isFollowing: false,
        cakeDay: 'Recently joined',
      })
    }

    // Mock profile users
    const stats = mockUserStats[id]
    if (stats) {
      return HttpResponse.json({
        ...stats,
        karma: stats.postKarma + stats.commentKarma,
        isFollowing: false,
      })
    }

    return HttpResponse.json({ message: 'User not found' }, { status: 404 })
  }),
]
