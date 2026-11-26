// Mock post service for testing purposes

const mockPosts = [
  {
    _id: "post-1",
    title: "What are your favorite programming languages?",
    content:
      "I'm currently learning web development and would love to hear which programming languages you enjoy using and why.",
    author: {
      _id: "user-1",
      username: "testuser",
    },
    community: {
      name: "programming",
    },
    createdAt: new Date().toISOString(),
    edited: false,
    score: 12,
    userVote: 0,
    commentCount: 3,
  },
];

export async function getPostById(postId) {
  await new Promise((resolve) => setTimeout(resolve, 500));

  const post = mockPosts.find((post) => post._id === postId);

  if (!post) {
    throw new Error("Post not found.");
  }

  return { ...post };
}

export async function votePost(postId, value) {
  await new Promise((resolve) => setTimeout(resolve, 300));

  const post = mockPosts.find((post) => post._id === postId);

  if (!post) {
    throw new Error("Post not found.");
  }

  post.score += value - post.userVote;
  post.userVote = value;

  return {
    score: post.score,
    userVote: post.userVote,
  };
}

export async function summarizePost(postId) {
  await new Promise((resolve) => setTimeout(resolve, 1200));

  const post = mockPosts.find((post) => post._id === postId);

  if (!post) {
    throw new Error("Post not found.");
  }

  return {
    summary:
      "This post asks the programming community to share their favorite programming languages and explain why they enjoy using them.",
  };
}