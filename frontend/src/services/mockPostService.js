import { getSavedUser } from '../features/auth/authStorage'
import { getPostAccount, getPostSnapshot, readPostData, setPostVote } from './postStore'

export async function getPostById(postId) {
  const data = readPostData(getPostSnapshot())
  const post = data.posts.find(({ id }) => id === postId)
  if (!post) throw new Error('Post not found.')

  return {
    ...post,
    _id: post.id,
    author: { _id: post.authorId, username: post.authorName },
    community: data.communities.find(({ name }) => post.community === `r/${name}`),
    score: post.upvotes,
    userVote: getPostAccount(data, getSavedUser()).votes[post.id] ?? 0,
    commentCount: post.commentsCount,
  }
}

export async function votePost(postId, value) {
  return setPostVote(getSavedUser(), postId, value)
}

const stopWords = new Set('about and are can for from has have how into that the their them these they this was were what when where which who will with would you your'.split(' '))

function keywords(text) {
  return (text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).filter((word) => !stopWords.has(word))
}

export async function summarizePost(postId) {
  const post = await getPostById(postId)
  const text = post.content.trim() || post.title
  const sentences = [...new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)]
    .map(({ segment }) => segment.trim()).filter(Boolean)
  const titleWords = new Set(keywords(post.title))
  const frequencies = new Map()
  for (const word of keywords(text)) frequencies.set(word, (frequencies.get(word) ?? 0) + 1)

  const ranked = sentences.map((sentence, index) => {
    const words = [...new Set(keywords(sentence))]
    const score = words.reduce((total, word) => total + frequencies.get(word) + (titleWords.has(word) ? 3 : 0), 0)
    return { sentence, index, score: score / Math.max(1, words.length) }
  })
  const excerpt = ranked.sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 2).sort((a, b) => a.index - b.index).map(({ sentence }) => sentence).join(' ')
  const summary = excerpt.length > 300 ? `${excerpt.slice(0, 299).replace(/\s+\S*$/, '')}…` : excerpt
  return { summary }
}
