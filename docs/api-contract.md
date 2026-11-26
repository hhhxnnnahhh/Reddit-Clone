# API Contract

Base URL: `/api` (set by `VITE_API_URL`). Mock handlers in `src/mocks/handlers/` must use these exact URLs and response shapes.

Authenticated requests send `Authorization: Bearer <token>`.

User object used in every response: `{ "id": number, "username": "string", "email": "string", "displayName": "string", "bio": "string", "avatarUrl": "string or null", "interests": ["string"] }`

## Template

### METHOD /api/path

- **Used by:** feature / page
- **Request body:** `{ ... }`
- **Success response (status):** `{ ... }`
- **Errors:** `status` - `{ "message": "..." }`

## Endpoints

### POST /api/auth/login

- **Used by:** Login page
- **Request body:** `{ "email": "string", "password": "string" }`
- **Success response (200):** `{ "token": "string", "user": { "id": number, "username": "string", "email": "string" } }`
- **Errors:** `401` - `{ "message": "Incorrect email or password" }`

### POST /api/auth/register

- **Used by:** Register page
- **Request body:** `{ "email": "string", "username": "string", "password": "string" }`
- **Success response (201):** `{ "token": "string", "user": { "id": number, "username": "string", "email": "string" } }`
- **Errors:** `409` - `{ "message": "Could not create account", "errors": { "email": "This email is already registered", "username": "This username is taken" } }` (the `errors` object only contains the fields that failed)

### GET /api/me

- **Used by:** Edit profile page
- **Request body:** none (needs the Authorization header)
- **Success response (200):** `{ "user": { ...user } }`
- **Errors:** `401` - `{ "message": "Not logged in" }`

### PATCH /api/me

- **Used by:** Edit profile page
- **Request body:** `{ "displayName": "string (max 30)", "bio": "string (max 200)" }`
- **Success response (200):** `{ "user": { ...user } }`
- **Errors:** `400` - `{ "message": "Could not update profile", "errors": { "displayName": "...", "bio": "..." } }`; `401` - `{ "message": "Not logged in" }`

### POST /api/me/interests

- **Used by:** Interests page (shown right after sign up)
- **Request body:** `{ "interests": ["string", "string", "string"] }` (at least 3)
- **Success response (200):** `{ "user": { ...user } }`
- **Errors:** `400` - `{ "message": "Pick at least 3 interests" }`; `401` - `{ "message": "Not logged in" }`

### POST /api/me/avatar

- **Used by:** Edit avatar page
- **Request body:** `multipart/form-data` with one file field named `avatar` (image, max 1MB)
- **Success response (200):** `{ "user": { ...user } }` (`avatarUrl` is the new image URL)
- **Errors:** `400` - `{ "message": "Please upload an image file" }` or `{ "message": "Image must be 1MB or smaller" }`; `401` - `{ "message": "Not logged in" }`
