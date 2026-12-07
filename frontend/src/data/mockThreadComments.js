
import { mockComments } from './mockComments'
import { mockUsers } from './mockUsers'

const threadComments = [
  {
    _id: "comment-1",
    postId: "post-1",
    content: "I personally enjoy Python because of its simplicity!",
    author: {
      _id: "user-1",
      username: "testuser",
    },
    parentCommentId: null,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    edited: false,
    isDeleted: false,
  },
  {
    _id: "comment-2",
    postId: "post-1",
    content: "Same here! It's especially useful for AI and ML.",
    author: {
      _id: "user-2",
      username: "anotheruser",
    },
    parentCommentId: "comment-1",
    createdAt: new Date(Date.now() - 1800000).toISOString(),
    edited: false,
    isDeleted: false,
  },
  {
    _id: "comment-3",
    postId: "post-1",
    content: "JavaScript is my favorite for web development.",
    author: {
      _id: "user-2",
      username: "anotheruser",
    },
    parentCommentId: null,
    createdAt: new Date(Date.now() - 900000).toISOString(),
    edited: false,
    isDeleted: false,
  },
];

export const mockThreadComments = [
  ...threadComments,
  ...mockComments.map((comment) => ({
    _id: comment.id,
    postId: comment.postId,
    content: comment.content,
    author: {
      _id: comment.authorId,
      username: mockUsers.find(({ id }) => id === comment.authorId)?.username || 'demo_user',
    },
    parentCommentId: null,
    createdAt: comment.createdAt,
    edited: false,
    isDeleted: false,
  })),
]
