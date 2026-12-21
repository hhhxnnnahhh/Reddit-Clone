# API Contract

**Full documentation of all 85 endpoints:** [API.md](API.md) and the Postman collection [postman/Reddit-Clone-API.postman_collection.json](postman/Reddit-Clone-API.postman_collection.json) (Postman -> Import).

Base URL: `/api` (set by `VITE_API_URL`). Every endpoint below is served by the real backend and stored in MongoDB.

Authenticated requests send `Authorization: Bearer <token>`.

User object used in every response: `{ "id": "string (MongoDB id)", "username": "string", "email": "string", "displayName": "string", "bio": "string", "avatarUrl": "string or null", "interests": ["string"] }`

## Template

### METHOD /api/path

- **Used by:** feature / page
- **Request body:** `{ ... }`
- **Success response (status):** `{ ... }`
- **Errors:** `status` - `{ "message": "..." }`

## Shared Atlas test setup

1. Set `MONGO_URI` in your local `backend/.env` to the project's `Cluster0` connection string with `/reddit_clone` as the database name. Use your own database credentials and keep the file out of Git.
2. In `frontend/.env.local`, set `VITE_API_URL=/api`. The Vite development proxy uses backend port 5001. If your backend uses another port, set `API_PROXY_TARGET` in the same file to its origin, such as `http://127.0.0.1:5000`.
3. Run `npm ci` in both folders, then run `npm run dev` in each folder and open the frontend URL printed by Vite.

## Endpoints

### Post feed and details

- `GET /api/posts` lists visible posts. Pass `sort=new|top|hot`, `page` (1–10000), `limit` (1–50), and optionally `communityId` or an exact `flair`. Defaults are `new`, page 1, and 10 results. It returns `{ posts, pagination: { page, limit, total, totalPages } }`. Top ranks by upvotes and accepts `period=all|day|week|month|year`. Hot weighs recent upvotes more heavily. Use `topic=News` to list posts from communities tagged News.
- Pass `list=saved` or `list=hidden` with an access token to see that account's list. The regular feed excludes posts hidden by the signed-in account. The other accounts can still see them.
- `GET /api/posts/communities` returns `{ communities: [{ id, name, title }] }` for the editor's community picker.
- `GET /api/posts/:postId` returns `{ post }`. A post includes its author and community, content, vote counts, and the current user's `saved`, `hidden`, and `userVote` fields.

### Create, edit, and delete posts

- `POST /api/posts` takes a required `title` (max 300 characters), optional `content` (max 10000 characters), and either `communityId` or `community` (such as `r/webdev`). It returns `201` and `{ post }`.
- Set `type` to `text` (default), `link`, `image`, `poll`, or `repost`. Optional `flair` accepts Discussion, Question, Showcase, Help, or News. Link posts require an HTTP(S) `linkUrl`. Image posts require a base64 `imageData` data URL for a JPG, PNG, or WebP up to 2 MiB, and accept `imageAlt`. Polls require 2–6 distinct `pollOptions`. Reposts require an `originalPostId`.
- `PATCH /api/posts/:postId` edits the title, body, flair, or the existing post type's link or image. `DELETE /api/posts/:postId` marks the post removed. Only the author can use these two endpoints. Both return `200` and `{ post }` on success.
- `GET /api/posts/:postId/image` returns image bytes. `POST /api/posts/:postId/poll` takes an authenticated voter's zero-based `{ option }` and returns their selection and aggregate results. Repeating the same vote is safe. A different vote from the same account returns `409`.
- Errors include `400` for invalid input, `401` without authentication, `403` for another author's post, and `404` for a missing community or post.

### Save and hide posts

- `PUT /api/posts/:postId/preferences/saved` or `/preferences/hidden` enables that preference for the signed-in account. `DELETE` on the same path disables it. The response is `{ postId, saved }` or `{ postId, hidden }`.
- Repeating the same request has the same effect. Saving and hiding are independent.

### Chat and custom feeds

- `GET /api/chat` returns the signed-in user's recent conversations and the usernames of available recipients. `GET /api/chat/:recipientId` returns up to 50 messages between the signed-in user and the recipient. Use the returned `nextBefore` as `?before=` to read older messages.
- `POST /api/chat/:recipientId` accepts `{ text, clientId }`. The text limit is 1,000 characters. Reuse the same `clientId` when retrying a send to avoid duplicate messages.
- `GET /api/custom-feeds` lists the signed-in user's feeds. `POST /api/custom-feeds` and `PATCH /api/custom-feeds/:feedId` accept `{ name, communityIds }`. `DELETE /api/custom-feeds/:feedId` removes the user's feed.
- Add `customFeedId` to `GET /api/posts` to list posts from the communities in that feed. The owner can use the normal sort, time range, flair, and pagination options.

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

### GET /api/me/stats

- **Used by:** karma in the user menu and profile, Trophy Case, trophy pop-up
- **Request body:** none (needs the Authorization header)
- **Success response (200):** `{ "stats": { "postKarma": number, "commentKarma": number, "karma": number, "postCount": number, "commentCount": number, "joinedCount": number, "savedCount": number, "bestPostScore": number } }`
- Post karma is upvotes minus downvotes on the user's visible posts. Comment karma is the sum of other users' votes (+1/-1) on the user's comments (`commentvotes` collection). `bestPostScore` is the most upvotes on one post.
- **Errors:** `401` - `{ "message": "Not logged in" }`

### GET /api/me/ad-draft

- **Used by:** Ad draft page (`/advertise/draft`)
- **Request body:** none (needs the Authorization header)
- **Success response (200):** `{ "adDraft": { "headline": "string", "copy": "string", "destination": "string" } }`, or `{ "adDraft": null }` if nothing is saved
- **Errors:** `401` - `{ "message": "Not logged in" }`

### PUT /api/me/ad-draft

- **Used by:** Ad draft page
- **Request body:** `{ "headline": "string (1-100)", "copy": "string (1-500)", "destination": "http:// or https:// link" }`
- **Success response (200):** `{ "adDraft": { "headline": "string", "copy": "string", "destination": "string" } }`
- **Errors:** `400` - `{ "message": "Could not save ad draft", "errors": { "headline": "...", "copy": "...", "destination": "..." } }` (only the fields that failed); `401` - `{ "message": "Not logged in" }`

### GET /api/notifications

- **Used by:** Notifications page and the dot on the bell in the navbar
- **Request body:** none (needs the Authorization header)
- **Success response (200):** `{ "notifications": [{ "id": "string", "type": "upvote | comment | reply", "text": "string", "community": "string", "link": "/post/:postId", "createdAt": "ISO date", "read": boolean }] }`
- Built from the database, newest first, at most 50: upvotes other users gave your posts, comments on your posts, and replies to your comments. Your own actions are not included.
- **Errors:** `401` - `{ "message": "Not logged in" }`

### POST /api/notifications/read-all

- **Used by:** "Mark all as read" button
- **Request body:** none (needs the Authorization header)
- **Success response (200):** `{ "message": "All notifications marked as read" }`
- **Errors:** `401` - `{ "message": "Not logged in" }`

### POST /api/notifications/:id/read

- **Used by:** clicking one notification
- **Request body:** none (needs the Authorization header). `:id` is the notification `id` from the list.
- **Success response (200):** `{ "message": "Notification marked as read" }`
- **Errors:** `401` - `{ "message": "Not logged in" }`
