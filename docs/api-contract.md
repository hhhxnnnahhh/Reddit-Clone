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

## Shared Atlas test setup

1. Set `MONGO_URI` in your local `backend/.env` to the project's `Cluster0` connection string with `/reddit_clone` as the database name. Use your own database credentials and keep the file out of Git.
2. In `frontend/.env.local`, set `VITE_USE_MOCKS=false` and `VITE_API_URL=/api` on separate lines. The Vite development proxy uses backend port 5001. If your backend uses another port, set `API_PROXY_TARGET` in the same file to its origin, such as `http://127.0.0.1:5000`.
3. Run `npm ci` in both folders, then run `npm run dev` in each folder and open the frontend URL printed by Vite.

## Endpoints

### Post feed and details

- `GET /api/posts` lists visible posts. Pass `sort=new|top`, `page` (1–10000), `limit` (1–50), and optionally `communityId`. Defaults are `new`, page 1, and 10 results. It returns `{ posts, pagination: { page, limit, total, totalPages } }`. Top sorts by upvotes, then newest. Both orders break ties by post ID.
- Pass `list=saved` or `list=hidden` with an access token to see that account's list. The regular feed excludes posts hidden by the signed-in account. The other accounts can still see them.
- `GET /api/posts/communities` returns `{ communities: [{ id, name, title }] }` for the editor's community picker.
- `GET /api/posts/:postId` returns `{ post }`. A post includes its author and community, content, vote counts, and the current user's `saved`, `hidden`, and `userVote` fields.

### Create, edit, and delete posts

- `POST /api/posts` takes a required `title` (max 300 characters), optional `content` (max 10000 characters), and either `communityId` or `community` (such as `r/webdev`). It returns `201` and `{ post }`.
- `PATCH /api/posts/:postId` takes `title`, `content`, or both. `DELETE /api/posts/:postId` marks the post removed. Only the author can use these two endpoints. Both return `200` and `{ post }` on success.
- Errors include `400` for invalid input, `401` without authentication, `403` for another author's post, and `404` for a missing community or post.

### Save and hide posts

- `PUT /api/posts/:postId/preferences/saved` or `/preferences/hidden` enables that preference for the signed-in account. `DELETE` on the same path disables it. The response is `{ postId, saved }` or `{ postId, hidden }`.
- Repeating the same request has the same effect. Saving and hiding are independent.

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
