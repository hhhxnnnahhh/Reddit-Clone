import { useMyStats } from './useMyStats'

// Karma of the logged-in user, counted by the backend from the votes in the database.
// Post karma = upvotes minus downvotes on your posts. Comment karma = votes on your comments.
export function useKarma() {
  const stats = useMyStats()
  return {
    postKarma: stats?.postKarma ?? 0,
    commentKarma: stats?.commentKarma ?? 0,
    total: stats?.karma ?? 0,
  }
}
