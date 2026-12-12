import { Sparkles, FileText, MessageSquare, Users, Bookmark, Flame, Award, Trophy } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { useMyStats } from '../../shared/useMyStats'

// Each trophy has a rule: a function that looks at the user's stats and says if it is earned.
const trophyList = [
  { id: 'welcome', name: 'Welcome to Reddit', description: 'Create an account.', icon: Sparkles, earned: (s) => s.loggedIn },
  { id: 'first-post', name: 'First Post', description: 'Publish your first post.', icon: FileText, earned: (s) => s.postCount >= 1 },
  { id: 'first-comment', name: 'First Comment', description: 'Write your first comment.', icon: MessageSquare, earned: (s) => s.commentCount >= 1 },
  { id: 'joiner', name: 'Joiner', description: 'Join a community.', icon: Users, earned: (s) => s.joinedCount >= 1 },
  { id: 'bookworm', name: 'Bookworm', description: 'Save a post.', icon: Bookmark, earned: (s) => s.savedCount >= 1 },
  { id: 'hot-post', name: 'Hot Post', description: 'Get 10 upvotes on one post.', icon: Flame, earned: (s) => s.bestPostScore >= 10 },
  { id: 'karma-10', name: '10 Karma Club', description: 'Reach 10 karma.', icon: Award, earned: (s) => s.karma >= 10 },
  { id: 'karma-100', name: '100 Karma Club', description: 'Reach 100 karma.', icon: Trophy, earned: (s) => s.karma >= 100 },
]

// Returns every trophy with an "earned" true/false, using the stats from the database.
// Returns an empty list until the stats are loaded.
export function useTrophies() {
  const { user } = useAuth()
  const stats = useMyStats()
  if (!stats) return []

  const allStats = { ...stats, loggedIn: Boolean(user) }
  return trophyList.map(({ earned, ...trophy }) => ({ ...trophy, earned: earned(allStats) }))
}
