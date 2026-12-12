
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5001/api";

function getAuthHeaders() {
  const token = localStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse(res) {
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

export async function getCommentsByPost(postId) {
  const res = await fetch(`${BASE_URL}/comments/post/${postId}`, {
    headers: getAuthHeaders(),
  });

  return handleResponse(res);
}

export async function createComment(postId, content, parentCommentId = null) {
  const res = await fetch(`${BASE_URL}/comments/post/${postId}`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({ content, parentCommentId }),
  });

  return handleResponse(res);
}

export async function editComment(commentId, content) {
  const res = await fetch(`${BASE_URL}/comments/${commentId}`, {
    method: "PATCH",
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

export async function voteOnComment(commentId, value) {
  const res = await fetch(`${BASE_URL}/comments/${commentId}/vote`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ value }),
  });

  return handleResponse(res);
}