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

/** Fetch all comments for a post (returned flat; nesting built client-side) */
export async function getCommentsByPost(postId) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/comments`, {
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}

/**
 * Create a comment or reply.
 * @param {string} postId
 * @param {string} content
 * @param {string|null} parentCommentId  null for top-level
 */
export async function createComment(postId, content, parentCommentId = null) {
  const res = await fetch(`${BASE_URL}/posts/${postId}/comments`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ content, parentCommentId }),
  });
  return handleResponse(res);
}

export async function editComment(commentId, content) {
  const res = await fetch(`${BASE_URL}/comments/${commentId}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ content }),
  });
  return handleResponse(res);
}

export async function deleteComment(commentId) {
  const res = await fetch(`${BASE_URL}/comments/${commentId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return handleResponse(res);
}
