
const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Temporary user until backend authentication is connected
const USERNAME = "SarahOssamaa";

async function handleResponse(res) {
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }

  return data;
}

// Get all drafts belonging to the current user
export async function getDrafts() {
  const res = await fetch(
    `${BASE_URL}/drafts?username=${encodeURIComponent(USERNAME)}`
  );

  return handleResponse(res);
}

// Create a new draft
export async function createDraft(draftData) {
  const res = await fetch(
    `${BASE_URL}/drafts?username=${encodeURIComponent(USERNAME)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(draftData),
    }
  );

  return handleResponse(res);
}

// Update an existing draft
export async function updateDraft(draftId, draftData) {
  const res = await fetch(
    `${BASE_URL}/drafts/${draftId}?username=${encodeURIComponent(USERNAME)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(draftData),
    }
  );

  return handleResponse(res);
}

// Delete a draft
export async function deleteDraft(draftId) {
  const res = await fetch(
    `${BASE_URL}/drafts/${draftId}?username=${encodeURIComponent(USERNAME)}`,
    {
      method: "DELETE",
    }
  );

  return handleResponse(res);
}
