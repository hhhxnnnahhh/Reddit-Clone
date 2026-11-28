// Mock comment service for testing purposes
import { getSavedUser } from '../features/auth/authStorage'
import { postAccountId } from './postStore'

const mockComments = [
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

let nextCommentId = 4;

const delay = (ms = 300) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function getCommentsByPost(postId) {
  await delay();

  return mockComments
    .filter((comment) => comment.postId === postId)
    .map((comment) => ({ ...comment }));
}

export async function createComment(
  postId,
  content,
  parentCommentId = null
) {
  const user = getSavedUser();
  if (!user) throw new Error("Log in to comment.");
  await delay();

  const newComment = {
    _id: `comment-${nextCommentId++}`,
    postId,
    content,
    author: {
      _id: postAccountId(user),
      username: user.username,
    },
    parentCommentId,
    createdAt: new Date().toISOString(),
    edited: false,
    isDeleted: false,
  };

  mockComments.push(newComment);

  return { ...newComment };
}

export async function editComment(commentId, content) {
  await delay();

  const comment = mockComments.find((c) => c._id === commentId);

  if (!comment) throw new Error("Comment not found.");

  comment.content = content;
  comment.edited = true;

  return { ...comment };
}

export async function deleteComment(commentId) {
  await delay();

  const comment = mockComments.find((c) => c._id === commentId);

  if (!comment) throw new Error("Comment not found.");

  comment.isDeleted = true;

  return { ...comment };
}
