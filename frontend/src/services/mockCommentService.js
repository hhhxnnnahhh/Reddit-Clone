import { getSavedUser } from '../features/auth/authStorage'
import { postAccountId, updatePostComments } from './postStore'

export async function createComment(postId, content, parentCommentId = null) {
  const user = getSavedUser()
  return updatePostComments(user, postId, (thread) => {
    if (parentCommentId && !thread.some(({ _id, isDeleted }) => _id === parentCommentId && !isDeleted)) {
      throw new Error('This comment is unavailable for replies.')
    }
    const comment = {
      _id: crypto.randomUUID(),
      postId,
      content,
      author: { _id: postAccountId(user), username: user.username },
      parentCommentId,
      createdAt: new Date().toISOString(),
      edited: false,
      isDeleted: false,
    }
    return { comments: [comment, ...thread], changed: comment }
  })
}

function changeComment(postId, commentId, update, allowModerator = false) {
  const user = getSavedUser()
  return updatePostComments(user, postId, (thread, isModerator) => {
    const comment = thread.find(({ _id, isDeleted }) => _id === commentId && !isDeleted)
    if (!comment) throw new Error('Comment not found.')
    if (comment.author._id !== postAccountId(user) && !(allowModerator && isModerator)) {
      throw new Error('You do not have permission to change this comment.')
    }
    const changed = { ...comment, ...update }
    return { comments: thread.map((item) => item._id === commentId ? changed : item), changed }
  })
}

export async function editComment(postId, commentId, content) {
  return changeComment(postId, commentId, { content, edited: true })
}

export async function deleteComment(postId, commentId) {
  return changeComment(postId, commentId, { isDeleted: true }, true)
}
