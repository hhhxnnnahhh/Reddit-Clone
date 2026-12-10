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

### Communities and viewing history

Authenticated endpoints use the same Bearer token as login. Public community reads accept an optional token to populate `joined`, `favorite`, and `isModerator`. A community response includes `id`, `name`, `title`, `description`, `avatar`, `banner`, `topics`, `membersCount`, and the membership fields.

| Endpoint | Request | Success |
| --- | --- | --- |
| GET /api/communities | Optional `topic` | 200, array of communities |
| GET /api/communities/:name | Community name | 200, community |
| POST /api/communities | Auth, `name`, `description`, optional `title`, `topics`, `avatar`, `banner` | 201, community with creator membership |
| GET /api/search/communities | `q` | 200, array of matching communities |
| GET /api/search | `q` | 200, `{ users, communities, posts }` |
| POST /api/memberships/join | Auth, `{ communityId }` | 201, updated community |
| POST /api/memberships/unjoin | Auth, `{ communityId }` | 200, updated community |
| GET /api/memberships/check | Auth, `communityId` | 200, `{ isMember, isFavorite }` |
| GET /api/memberships/joined | Auth | 200, joined communities |
| POST /api/memberships/favorite/:communityId | Auth | 200, `{ favorite }` |
| GET /api/me/history | Auth | 200, newest-first array of entries with `postId`, `viewedAt`, and available post metadata |
| POST /api/me/history | Auth, `{ postId }` | 204, records or updates the view |
| DELETE /api/me/history | Auth | 204, clears the signed-in user's history |
| GET /api/posts/:postId | Post ID | 200, visible post detail |

Protected routes return 401 without a valid token. Invalid input returns 400, missing records return 404, and a duplicate community name returns 409. Errors use `{ message }`.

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
