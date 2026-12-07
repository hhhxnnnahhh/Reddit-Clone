import { Sparkles, FileText, MessageSquare, Users, Bookmark, Flame, Award, Trophy } from 'lucide-react'
import { usePosts } from '../posts/usePosts'
import { postAccountId } from '../../services/postStore'
import { calculateKarma } from '../../shared/karma'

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

// Returns every trophy with an "earned" true/false. It updates by itself when the data changes.
export function useTrophies() {
  const { posts, comments, account, user } = usePosts()
  const accountId = postAccountId(user)

  const myPosts = posts.filter((post) => post.authorId === accountId)
  const myComments = comments.filter((comment) => !comment.isDeleted && comment.author?._id === accountId)

  const stats = {
    loggedIn: Boolean(user),
    postCount: myPosts.length,
    commentCount: myComments.length,
    joinedCount: account.joined.length,
    savedCount: account.saved.length,
    bestPostScore: Math.max(0, ...myPosts.map((post) => post.upvotes ?? 0)),
    karma: calculateKarma(posts, comments, accountId).total,
  }

  return trophyList.map(({ earned, ...trophy }) => ({ ...trophy, earned: earned(stats) }))
}
