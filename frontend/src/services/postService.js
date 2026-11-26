const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function getAuthHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}


export async function getPostById(postId) {
  const res = await fetch(`${BASE_URL}/posts/${postId}`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}

/**
 * Vote on a post.
 * @param {string} postId
 * @param {1 | -1 | 0} value  1=upvote, -1=downvote, 0=remove vote
 */
export async function votePost(postId, value) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/vote`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ value }),
  });
  return handleResponse(res);
}

// Pair 3 - Member A (Post editing and deletion)

// export async function deletePost(postId) {
//   const res = await fetch(`${BASE_URL}/posts/${postId}`, {
//     method: "DELETE",
//     headers: getAuthHeaders(),
//   });
//   return handleResponse(res);
// }

// export async function editPost(postId, { title, content }) {
//   const res = await fetch(`${BASE_URL}/posts/${postId}`, {
//     method: "PUT",
//     headers: getAuthHeaders(),
//     body: JSON.stringify({ title, content }),
//   });
//   return handleResponse(res);
// }


/**
 * Ask the AI to summarize this post.
 * Backend sends post text to an LLM API and returns { summary: "..." }
 */
export async function summarizePost(postId) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/summarize`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}
