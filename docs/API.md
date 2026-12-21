# Reddit Clone API

REST API of the Reddit Clone (Express + MongoDB). Every endpoint returns JSON.

## Base URL
All URLs start with `{{baseUrl}}`.
- Local: `http://localhost:5001/api` (start the backend with `npm run dev` in `backend/`)
- Online: the Railway URL of the backend followed by `/api`

Change `baseUrl` in the collection's **Variables** tab to switch.

## Authentication
The API uses JWT tokens.
1. Run **Auth -> Login** (or **Register**). Its script saves the returned token into the `token` variable.
2. The collection sends `Authorization: Bearer {{token}}` on every request. Public requests are set to *No Auth*.

A token is valid for 7 days. A missing or wrong token on a protected endpoint returns:
```json
401 { "message": "Not logged in" }
```
Each request says if its auth is **required**, **optional** (works without, but gives more with a token), **none**, or **moderator** (you must moderate that community, otherwise `403 { "message": "Moderator access required" }`).

## Errors
Errors always look like `{ "message": "..." }`. Form errors also have `errors` with one message per field, for example:
```json
400 { "message": "Could not create account", "errors": { "password": "Password must be at least 8 characters" } }
```
Status codes: 200 OK, 201 Created, 204 No Content, 400 invalid input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (already exists), 429 too many requests, 500 server error.

## Rate limits
Login: 10 tries / 15 min per email. Register: 10 / hour per network. AI summary: 5 / min per user. Chatbot: 10 / min per user. Over the limit returns 429.

## Variables
| Variable | Used for |
|---|---|
| `baseUrl` | start of every URL |
| `token` | JWT, filled by Login / Register |
| `postId`, `commentId` | a post / comment. Create post and Create comment overwrite them with the new ids |
| `communityName`, `communityId` | a community (name for URLs like /communities/:name, id for bodies) |
| `username`, `userId` | another user (profile, chat, moderation) |
| `draftId`, `feedId` | filled by Create draft / Create custom feed |
| `notificationId` | copy an `id` from Get notifications |

## Suggested order to try it
Login -> Get feed -> Create post -> Vote on post -> Create comment -> Summarize post -> Ask chatbot -> Delete post.

## Endpoints

| Auth | |
|---|---|
| `POST /auth/register` | Register |
| `POST /auth/login` | Login |

| Me | |
|---|---|
| `GET /me` | Get my account |
| `PATCH /me` | Update my profile |
| `POST /me/interests` | Save my interests |
| `POST /me/avatar` | Upload my avatar |
| `GET /me/stats` | Get my stats |
| `GET /me/ad-draft` | Get my ad draft |
| `PUT /me/ad-draft` | Save my ad draft |
| `GET /me/upvoted` | Get my upvoted posts |
| `GET /me/downvoted` | Get my downvoted posts |

| History | |
|---|---|
| `GET /me/history` | Get view history |
| `POST /me/history` | Add post to history |
| `DELETE /me/history` | Clear history |

| Users | |
|---|---|
| `GET /users/:username` | Get user profile |
| `GET /users/:username/posts` | Get user posts |
| `GET /users/:username/comments` | Get user comments |

| Posts | |
|---|---|
| `GET /posts` | Get feed |
| `POST /posts` | Create post |
| `GET /posts/communities` | Get communities for post form |
| `GET /posts/:postId` | Get post |
| `PATCH /posts/:postId` | Edit post |
| `DELETE /posts/:postId` | Delete post |
| `GET /posts/:postId/image` | Get post image |
| `POST /posts/:postId/poll` | Vote in poll |
| `POST /posts/:postId/vote` | Vote on post |
| `PUT /posts/:postId/preferences/:kind` | Save or hide post |
| `DELETE /posts/:postId/preferences/:kind` | Unsave or unhide post |
| `POST /posts/:postId/report` | Report post |

| Comments | |
|---|---|
| `GET /comments/post/:postId` | Get comments of post |
| `POST /comments/post/:postId` | Create comment |
| `PATCH /comments/:commentId` | Edit comment |
| `DELETE /comments/:commentId` | Delete comment |
| `POST /comments/:commentId/vote` | Vote on comment |

| Communities | |
|---|---|
| `GET /communities` | List communities |
| `GET /communities/filter` | Filter communities by topic |
| `GET /communities/joined` | Get joined communities |
| `GET /communities/with-favorites` | Get joined communities with favorites |
| `GET /communities/:name` | Get community |
| `POST /communities` | Create community |
| `GET /communities/:name/posts` | Get community posts |
| `GET /communities/:name/moderators` | Get community moderators |
| `GET /communities/:name/health` | Community health check |

| Memberships | |
|---|---|
| `POST /memberships/join` | Join community |
| `POST /memberships/unjoin` | Leave community |
| `GET /memberships/check` | Check membership |
| `GET /memberships/joined` | Get my memberships |
| `POST /memberships/favorite/:communityId` | Toggle favorite |

| Moderation | |
|---|---|
| `PATCH /communities/:name` | Update community settings |
| `POST /communities/:name/moderators` | Add moderator |
| `DELETE /communities/:name/moderators/:userId` | Remove moderator |
| `PATCH /communities/:name/posts/:postId/remove` | Remove post |
| `DELETE /communities/:name/posts/:postId` | Remove post (DELETE) |
| `PATCH /communities/:name/posts/:postId/restore` | Restore post |
| `PATCH /communities/:name/comments/:commentId/remove` | Remove comment |
| `DELETE /communities/:name/comments/:commentId` | Remove comment (DELETE) |
| `GET /communities/:name/analytics` | Get community analytics |
| `GET /communities/:name/mod/queue` | Get mod queue |
| `POST /communities/:name/mod/queue/action` | Mod queue action |
| `PATCH /communities/:name/mod/posts/:postId/controls` | Update post controls |
| `GET /communities/:name/mod/users` | Get community members |
| `POST /communities/:name/mod/users/:userId/action` | Moderate user |
| `GET /communities/:name/mod/settings` | Get mod settings |
| `PATCH /communities/:name/mod/settings` | Update mod settings |
| `GET /communities/:name/mod/logs` | Get mod log |

| Search | |
|---|---|
| `GET /search` | Search everything |
| `GET /search/users` | Search users |
| `GET /search/communities` | Search communities |

| Drafts | |
|---|---|
| `GET /drafts` | Get my drafts |
| `POST /drafts` | Create draft |
| `PUT /drafts/:draftId` | Update draft |
| `DELETE /drafts/:draftId` | Delete draft |

| Custom Feeds | |
|---|---|
| `GET /custom-feeds` | Get my custom feeds |
| `POST /custom-feeds` | Create custom feed |
| `PATCH /custom-feeds/:feedId` | Update custom feed |
| `DELETE /custom-feeds/:feedId` | Delete custom feed |

| Notifications | |
|---|---|
| `GET /notifications` | Get notifications |
| `POST /notifications/read-all` | Mark all as read |
| `POST /notifications/:id/read` | Mark one as read |

| Chat | |
|---|---|
| `GET /chat` | Get chat list |
| `GET /chat/:recipientId` | Get messages with user |
| `POST /chat/:recipientId` | Send message |

| Reports | |
|---|---|
| `POST /reports` | Report post or comment |

| AI | |
|---|---|
| `POST /posts/:postId/summarize` | Summarize post |
| `POST /chatbot` | Ask chatbot |

## Auth

Create an account and log in. Both return a JWT `token`. Login and Register save it in the `token` variable automatically.

### Register

`POST /auth/register`

Creates a new account and logs it in.

**Auth:** none. Public endpoint.

Rules: valid email, username 3-20 letters/numbers/underscores, password at least 8 characters. Limited to 10 sign-ups per hour per network.

**Errors:**
- `400` invalid email, username or password (see `errors`)
- `409` email already registered or username taken
- `429` too many sign-ups

Request body:
```json
{
  "email": "newuser@example.com",
  "username": "new_user",
  "password": "password123"
}
```

Response `201 Created`:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...(JWT token)",
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "new_user",
    "email": "newuser@example.com",
    "displayName": "new_user",
    "bio": "",
    "avatarUrl": null,
    "interests": []
  }
}
```

Response `400 Invalid fields`:
```json
{
  "message": "Could not create account",
  "errors": {
    "password": "Password must be at least 8 characters"
  }
}
```

Response `409 Already taken`:
```json
{
  "message": "Could not create account",
  "errors": {
    "username": "This username is taken"
  }
}
```

### Login

`POST /auth/login`

Logs a user in with email and password. Returns a JWT token (valid for 7 days) and the user object.

**Auth:** none. Public endpoint.

Limited to 10 tries per email every 15 minutes.

**Errors:**
- `401` wrong email or password
- `429` too many login attempts

Request body:
```json
{
  "email": "your-email@example.com",
  "password": "your-password"
}
```

Response `200 OK`:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...(JWT token)",
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "email": "chucky@example.com",
    "displayName": "chucky",
    "bio": "",
    "avatarUrl": null,
    "interests": [
      "Games",
      "Technology",
      "Movies"
    ]
  }
}
```

Response `401 Wrong password`:
```json
{
  "message": "Incorrect email or password"
}
```

## Me

The logged-in user's own account. Every request needs a token.

### Get my account

`GET /me`

Returns the logged-in user.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` missing or invalid token

Response `200 OK`:
```json
{
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "email": "chucky@example.com",
    "displayName": "chucky",
    "bio": "",
    "avatarUrl": null,
    "interests": [
      "Games",
      "Technology",
      "Movies"
    ]
  }
}
```

Response `401 Not logged in`:
```json
{
  "message": "Not logged in"
}
```

### Update my profile

`PATCH /me`

Changes the display name (max 30 chars) and bio (max 200 chars).

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` display name or bio too long
- `401` not logged in

Request body:
```json
{
  "displayName": "Chucky",
  "bio": "I like space."
}
```

Response `200 OK`:
```json
{
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "email": "chucky@example.com",
    "displayName": "Chucky",
    "bio": "I like space.",
    "avatarUrl": null,
    "interests": [
      "Games",
      "Technology",
      "Movies"
    ]
  }
}
```

Response `400 Too long`:
```json
{
  "message": "Could not update profile",
  "errors": {
    "bio": "Bio must be 200 characters or less"
  }
}
```

### Save my interests

`POST /me/interests`

Saves the topics picked during onboarding. At least 3 are needed.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` fewer than 3 interests
- `401` not logged in

Request body:
```json
{
  "interests": [
    "Games",
    "Technology",
    "Movies"
  ]
}
```

Response `200 OK`:
```json
{
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "email": "chucky@example.com",
    "displayName": "chucky",
    "bio": "",
    "avatarUrl": null,
    "interests": [
      "Games",
      "Technology",
      "Movies"
    ]
  }
}
```

Response `400 Too few`:
```json
{
  "message": "Pick at least 3 interests"
}
```

### Upload my avatar

`POST /me/avatar`

Uploads a profile picture as `multipart/form-data` with a file field called `avatar`. Max 1 MB. The image is saved as a data URL.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

In Postman: Body -> form-data -> key `avatar`, type File, then pick an image.

**Errors:**
- `400` not an image or bigger than 1 MB
- `401` not logged in

Request body: `multipart/form-data` with a file field `avatar`.

Response `200 OK`:
```json
{
  "user": {
    "id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "email": "chucky@example.com",
    "displayName": "chucky",
    "bio": "",
    "avatarUrl": "data:image/png;base64,iVBORw0KGgo...",
    "interests": [
      "Games",
      "Technology",
      "Movies"
    ]
  }
}
```

Response `400 Too big`:
```json
{
  "message": "Image must be 1MB or smaller"
}
```

### Get my stats

`GET /me/stats`

Karma and the counts used for trophies, all counted from the database.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "stats": {
    "postKarma": 12,
    "commentKarma": 4,
    "karma": 16,
    "postCount": 3,
    "commentCount": 7,
    "joinedCount": 4,
    "savedCount": 2,
    "bestPostScore": 9
  }
}
```

### Get my ad draft

`GET /me/ad-draft`

Returns the saved ad draft, or `null` if there is none.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "adDraft": {
    "headline": "Learn AI",
    "copy": "Free course for students.",
    "destination": "https://example.com"
  }
}
```

### Save my ad draft

`PUT /me/ad-draft`

Saves an ad draft: headline (1-100 chars), copy (1-500 chars) and a destination link starting with http:// or https://.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid headline, copy or link
- `401` not logged in

Request body:
```json
{
  "headline": "Learn AI",
  "copy": "Free course for students.",
  "destination": "https://example.com"
}
```

Response `200 OK`:
```json
{
  "adDraft": {
    "headline": "Learn AI",
    "copy": "Free course for students.",
    "destination": "https://example.com"
  }
}
```

Response `400 Invalid link`:
```json
{
  "message": "Could not save ad draft",
  "errors": {
    "destination": "Use a link that starts with http:// or https://"
  }
}
```

### Get my upvoted posts

`GET /me/upvoted`

Posts the user upvoted, newest vote first, with pagination.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

| Query param | Example | Meaning |
|---|---|---|
| `page` | `1` | Page number (default 1) |
| `limit` | `10` | Posts per page, 1-50 (default 10) |

Response `200 OK`:
```json
{
  "posts": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "type": "text",
      "flair": "",
      "poll": null,
      "authorId": "6b1da635d66f043954ec329c",
      "authorName": "fara7",
      "author": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7",
        "displayName": "fara7",
        "avatarUrl": null
      },
      "communityId": "6b1e8dc73e569ac38e6c5329",
      "community": "r/pluto",
      "communityName": "pluto",
      "upvotes": 3,
      "downvotes": 0,
      "commentsCount": 1,
      "userVote": 1,
      "saved": false,
      "hidden": false,
      "status": "approved",
      "isLocked": false,
      "isPinned": false,
      "isNsfw": false,
      "isSpoiler": false,
      "createdAt": "2026-12-13T13:15:40.595Z",
      "updatedAt": "2026-12-13T13:15:40.595Z",
      "votedAt": "2026-12-13T13:15:40.595Z"
    }
  ],
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "totalPosts": 1
}
```

### Get my downvoted posts

`GET /me/downvoted`

Posts the user downvoted, newest vote first, with pagination.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

| Query param | Example | Meaning |
|---|---|---|
| `page` | `1` | Page number (default 1) |
| `limit` | `10` | Posts per page, 1-50 (default 10) |

Response `200 OK`:
```json
{
  "posts": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "type": "text",
      "flair": "",
      "poll": null,
      "authorId": "6b1da635d66f043954ec329c",
      "authorName": "fara7",
      "author": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7",
        "displayName": "fara7",
        "avatarUrl": null
      },
      "communityId": "6b1e8dc73e569ac38e6c5329",
      "community": "r/pluto",
      "communityName": "pluto",
      "upvotes": 3,
      "downvotes": 0,
      "commentsCount": 1,
      "userVote": -1,
      "saved": false,
      "hidden": false,
      "status": "approved",
      "isLocked": false,
      "isPinned": false,
      "isNsfw": false,
      "isSpoiler": false,
      "createdAt": "2026-12-13T13:15:40.595Z",
      "updatedAt": "2026-12-13T13:15:40.595Z",
      "votedAt": "2026-12-13T13:15:40.595Z"
    }
  ],
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "totalPosts": 1
}
```

## History

Recently viewed posts of the logged-in user (max 100). Also reachable at `/users/history`.

### Get view history

`GET /me/history`

Recently viewed posts, newest first.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
[
  {
    "postId": "6b1e9a7c4359b58e26a2ab59",
    "viewedAt": "2026-12-13T13:15:40.595Z",
    "title": "regression",
    "communityName": "pluto"
  }
]
```

### Add post to history

`POST /me/history`

Records that the user opened a post. Moves it to the top if it was already there.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid post id
- `401` not logged in
- `404` post not found

Request body:
```json
{
  "postId": "{{postId}}"
}
```

Response `204 No Content`:

(no body)

Response `404 Post not found`:
```json
{
  "message": "Post not found."
}
```

### Clear history

`DELETE /me/history`

Removes all viewed posts from the history.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `204 No Content`:

(no body)

## Users

Public profiles. No login needed.

### Get user profile

`GET /users/:username`

Public profile of a user.

**Auth:** none. Public endpoint.

**Errors:**
- `404` user not found

Response `200 OK`:
```json
{
  "id": "6b1da635d66f043954ec329c",
  "username": "fara7",
  "displayName": "fara7",
  "avatar": "",
  "avatarUrl": "",
  "bio": "",
  "karma": 0,
  "cakeDay": "December 2026",
  "createdAt": "2026-12-13T13:15:40.595Z"
}
```

Response `404 User not found`:
```json
{
  "message": "User not found"
}
```

### Get user posts

`GET /users/:username/posts`

Visible posts written by the user, newest first.

**Auth:** none. Public endpoint.

**Errors:**
- `404` user not found

Response `200 OK`:
```json
[
  {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "authorId": "6b1da635d66f043954ec329c",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "fromApi": true
  }
]
```

### Get user comments

`GET /users/:username/comments`

Comments written by the user, each with its parent post and score.

**Auth:** none. Public endpoint.

**Errors:**
- `404` user not found

Response `200 OK`:
```json
[
  {
    "_id": "6b1da8fe2f0e18fb63f7bf37",
    "id": "6b1da8fe2f0e18fb63f7bf37",
    "content": "Nice post!",
    "body": "Nice post!",
    "author": {
      "_id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "postId": "6b1e9a7c4359b58e26a2ab59",
    "post": {
      "_id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "communityName": "pluto",
      "community": {
        "name": "pluto",
        "avatar": ""
      }
    },
    "score": 2,
    "createdAt": "2026-12-13T13:15:40.595Z"
  }
]
```

## Posts

The feed and everything you can do with one post. Create post saves the new id in `postId`, so Edit and Delete work on your own post.

### Get feed

`GET /posts`

The home feed with sorting, filters and pagination. With a token, posts you hid are left out and your votes are included.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

**Errors:**
- `400` invalid sort, list, id or pagination
- `401` list=saved/hidden or customFeedId without a token
- `404` custom feed not found

| Query param | Example | Meaning |
|---|---|---|
| `sort` | `hot` | `new` (default), `top` or `hot` |
| `page` | `1` | Page number (default 1) |
| `limit` | `10` | Posts per page, 1-50 (default 10) |
| `list` | `feed` | `feed` (default), `saved` or `hidden`. saved/hidden need a token |
| `period` | `week` | With sort=top: `day`, `week`, `month`, `year` or `all` |
| `communityId` | `{{communityId}}` | Only posts from this community |
| `flair` | `Question` | `Discussion`, `Question`, `Showcase`, `Help` or `News` |
| `topic` | `News` | Only `News` is supported |
| `customFeedId` | `{{feedId}}` | Posts from one of your custom feeds (needs a token) |

Response `200 OK`:
```json
{
  "posts": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "type": "text",
      "flair": "",
      "poll": null,
      "authorId": "6b1da635d66f043954ec329c",
      "authorName": "fara7",
      "author": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7",
        "displayName": "fara7",
        "avatarUrl": null
      },
      "communityId": "6b1e8dc73e569ac38e6c5329",
      "community": "r/pluto",
      "communityName": "pluto",
      "upvotes": 3,
      "downvotes": 0,
      "commentsCount": 1,
      "userVote": 0,
      "saved": false,
      "hidden": false,
      "status": "approved",
      "isLocked": false,
      "isPinned": false,
      "isNsfw": false,
      "isSpoiler": false,
      "createdAt": "2026-12-13T13:15:40.595Z",
      "updatedAt": "2026-12-13T13:15:40.595Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 22,
    "totalPages": 3
  }
}
```

Response `400 Invalid query`:
```json
{
  "message": "Invalid sort, list, community ID, or pagination."
}
```

### Create post

`POST /posts`

Creates a post in a community. Send `community` (name) or `communityId`.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

- `type`: `text` (default), `link` (needs `linkUrl`), `image` (needs `imageData` as a base64 data URL, max 2 MB), `poll` (needs 2-6 `pollOptions`), `repost` (needs `originalPostId`).
- `flair`: optional, one of `Discussion`, `Question`, `Showcase`, `Help`, `News`.
- If the community requires approval and you are not a moderator, the post starts as `pending`.
- Community safety filters (banned words, minimum karma/age) can flag or remove the post automatically.

**Errors:**
- `400` invalid fields (see `errors`)
- `401` not logged in
- `403` banned or muted in the community
- `404` community or original post not found

Request body:
```json
{
  "title": "My first post",
  "content": "Hello from Postman",
  "community": "{{communityName}}",
  "flair": "Discussion",
  "type": "text"
}
```

Response `201 Created`:
```json
{
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "My first post",
    "content": "Hello from Postman",
    "type": "text",
    "flair": "Discussion",
    "poll": null,
    "authorId": "6b294b4e64a80ed820e3ffe8",
    "authorName": "chucky",
    "author": {
      "id": "6b294b4e64a80ed820e3ffe8",
      "username": "chucky",
      "displayName": "chucky",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 0,
    "downvotes": 0,
    "commentsCount": 0,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "pending",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `400 Invalid post`:
```json
{
  "message": "Invalid post.",
  "errors": {
    "title": "Enter a title from 1 to 300 characters."
  }
}
```

Response `403 Banned`:
```json
{
  "message": "You are banned from r/pluto."
}
```

### Get communities for post form

`GET /posts/communities`

Short list of all communities (id, name, title) for the "choose a community" menu.

**Auth:** none. Public endpoint.

Response `200 OK`:
```json
{
  "communities": [
    {
      "id": "6b1e8dc73e569ac38e6c5329",
      "name": "pluto",
      "title": "pluto"
    }
  ]
}
```

### Get post

`GET /posts/:postId`

One post. Pending posts are only visible to their author and moderators.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

**Errors:**
- `400` invalid post id
- `404` post not found

Response `200 OK`:
```json
{
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "type": "text",
    "flair": "",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "approved",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `404 Post not found`:
```json
{
  "message": "Post not found"
}
```

### Edit post

`PATCH /posts/:postId`

The author edits the title, content or flair. The community, type and poll cannot change.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` nothing valid to change
- `401` not logged in
- `403` you are not the author
- `404` post not found

Request body:
```json
{
  "title": "My first post (edited)",
  "content": "Updated text"
}
```

Response `200 OK`:
```json
{
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "My first post (edited)",
    "content": "Updated text",
    "type": "text",
    "flair": "",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "approved",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `403 Not the author`:
```json
{
  "message": "Only the author can change this post"
}
```

### Delete post

`DELETE /posts/:postId`

The author deletes the post for good, with its comments, votes and reports.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in
- `403` you are not the author
- `404` post not found

Response `200 OK`:
```json
{
  "message": "Post deleted"
}
```

Response `403 Not the author`:
```json
{
  "message": "Only the author can change this post"
}
```

### Get post image

`GET /posts/:postId/image`

Returns the image file of an image post (PNG, JPEG or WebP bytes, not JSON).

**Auth:** none. Public endpoint.

**Errors:**
- `404` not an image post or no image

Response `404 Image not found`:
```json
{
  "message": "Image not found"
}
```

### Vote in poll

`POST /posts/:postId/poll`

Picks an option (index starting at 0) in a poll post. Each user votes once.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid option
- `401` not logged in
- `404` poll not found
- `409` already voted for another option

Request body:
```json
{
  "option": 0
}
```

Response `200 OK`:
```json
{
  "poll": {
    "options": [
      "Yes",
      "No"
    ],
    "counts": [
      4,
      1
    ],
    "selected": 0
  }
}
```

Response `409 Already voted`:
```json
{
  "message": "You have already voted in this poll."
}
```

### Vote on post

`POST /posts/:postId/vote`

Upvote (`1`), downvote (`-1`) or remove your vote (`0`). Returns the new counts.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` value is not 1, -1 or 0
- `401` not logged in
- `404` post not found

Request body:
```json
{
  "value": 1
}
```

Response `200 OK`:
```json
{
  "postId": "6b1e9a7c4359b58e26a2ab59",
  "upvotes": 4,
  "downvotes": 0,
  "userVote": 1
}
```

Response `400 Bad value`:
```json
{
  "message": "Vote value must be 1, -1, or 0"
}
```

### Save or hide post

`PUT /posts/:postId/preferences/:kind`

Saves (`kind` = `saved`) or hides (`kind` = `hidden`) a post for the user.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` kind is not saved or hidden
- `401` not logged in
- `404` post not found

Response `200 OK`:
```json
{
  "postId": "6b1e9a7c4359b58e26a2ab59",
  "saved": true
}
```

Response `404 Post not found`:
```json
{
  "message": "Post not found"
}
```

### Unsave or unhide post

`DELETE /posts/:postId/preferences/:kind`

Undoes "Save or hide post".

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` kind is not saved or hidden
- `401` not logged in

Response `200 OK`:
```json
{
  "postId": "6b1e9a7c4359b58e26a2ab59",
  "saved": false
}
```

### Report post

`POST /posts/:postId/report`

Reports a post to the community moderators. They get a notification.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` missing reason or invalid id
- `401` not logged in
- `404` post not found

Request body:
```json
{
  "reason": "Spam",
  "details": "Same link posted many times"
}
```

Response `201 Created`:
```json
{
  "report": {
    "_id": "6b2a1c0e5f2d4a0012ab34d0",
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "targetType": "post",
    "targetId": "6b1e9a7c4359b58e26a2ab59",
    "reporterId": "6b294b4e64a80ed820e3ffe8",
    "reason": "Spam",
    "details": "Same link posted many times",
    "status": "open",
    "createdAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `400 No reason`:
```json
{
  "message": "Report reason is required."
}
```

## Comments

Comments and replies on posts. Create comment saves the new id in `commentId`.

### Get comments of post

`GET /comments/post/:postId`

All comments of a post, oldest first. Replies have `parentCommentId`. Each has a `score` and your `userVote`. Comments removed by a moderator have `isRemoved: true` and their content is replaced by `[removed]`; comments deleted by their author say `[deleted]`.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

**Errors:**
- `400` invalid post id
- `404` post not found

Response `200 OK`:
```json
[
  {
    "_id": "6b1da8fe2f0e18fb63f7bf37",
    "postId": "6b1e9a7c4359b58e26a2ab59",
    "authorId": {
      "_id": "6b294b4e64a80ed820e3ffe8",
      "username": "chucky",
      "displayName": "chucky",
      "avatarUrl": null
    },
    "parentCommentId": null,
    "content": "Random forest is great for this.",
    "isDeleted": false,
    "isRemoved": false,
    "status": "active",
    "editedAt": null,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "score": 2,
    "userVote": 0
  }
]
```

Response `404 Post not found`:
```json
{
  "message": "Post not found"
}
```

### Create comment

`POST /comments/post/:postId`

Adds a comment to a post. Send `parentCommentId` to reply to another comment.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` empty content or invalid id
- `401` not logged in
- `403` post is locked, or you are banned/muted
- `404` post or parent comment not found

Request body:
```json
{
  "content": "Random forest is great for this.",
  "parentCommentId": null
}
```

Response `201 Created`:
```json
{
  "_id": "6b1da8fe2f0e18fb63f7bf37",
  "postId": "6b1e9a7c4359b58e26a2ab59",
  "authorId": {
    "_id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "displayName": "chucky",
    "avatarUrl": null
  },
  "parentCommentId": null,
  "content": "Random forest is great for this.",
  "isDeleted": false,
  "isRemoved": false,
  "status": "active",
  "editedAt": null,
  "createdAt": "2026-12-13T13:15:40.595Z",
  "updatedAt": "2026-12-13T13:15:40.595Z"
}
```

Response `403 Locked`:
```json
{
  "message": "Comments are locked on this post."
}
```

### Edit comment

`PATCH /comments/:commentId`

The author changes the text of a comment.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` empty content or invalid id
- `401` not logged in
- `403` you are not the author
- `404` comment not found

Request body:
```json
{
  "content": "Edited comment text"
}
```

Response `200 OK`:
```json
{
  "_id": "6b1da8fe2f0e18fb63f7bf37",
  "postId": "6b1e9a7c4359b58e26a2ab59",
  "authorId": {
    "_id": "6b294b4e64a80ed820e3ffe8",
    "username": "chucky",
    "displayName": "chucky",
    "avatarUrl": null
  },
  "parentCommentId": null,
  "content": "Edited comment text",
  "isDeleted": false,
  "isRemoved": false,
  "status": "active",
  "editedAt": "2026-12-13T13:15:40.595Z",
  "createdAt": "2026-12-13T13:15:40.595Z",
  "updatedAt": "2026-12-13T13:15:40.595Z"
}
```

Response `403 Not the author`:
```json
{
  "message": "Not authorized to edit this comment"
}
```

### Delete comment

`DELETE /comments/:commentId`

The author deletes a comment. It stays in the thread as `[deleted]` so replies keep their place.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid id
- `401` not logged in
- `403` you are not the author
- `404` comment not found

Response `200 OK`:
```json
{
  "message": "Comment deleted successfully"
}
```

Response `403 Not the author`:
```json
{
  "message": "Not authorized to delete this comment"
}
```

### Vote on comment

`POST /comments/:commentId/vote`

Upvote (`1`), downvote (`-1`) or remove your vote (`0`) on a comment.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` value is not 1, -1 or 0
- `401` not logged in
- `404` comment not found

Request body:
```json
{
  "value": 1
}
```

Response `200 OK`:
```json
{
  "commentId": "6b1da8fe2f0e18fb63f7bf37",
  "score": 3,
  "userVote": 1
}
```

Response `404 Comment not found`:
```json
{
  "message": "Comment not found"
}
```

## Communities

Browsing and creating communities (subreddits).

### List communities

`GET /communities`

All communities sorted by name, with member counts. With a token each one also says if you joined it.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

| Query param | Example | Meaning |
|---|---|---|
| `topic` | `Science` | Only communities with this topic (`All` = no filter) |

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

### Filter communities by topic

`GET /communities/filter`

Same as "List communities" (kept for the explore page).

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

| Query param | Example | Meaning |
|---|---|---|
| `topic` | `Science` | Topic name, or `All` |

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

### Get joined communities

`GET /communities/joined`

Communities the user joined, with `favorite` and `role`.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

### Get joined communities with favorites

`GET /communities/with-favorites`

Same result as "Get joined communities" (used by the sidebar).

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": true,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

### Get community

`GET /communities/:name`

One community by name (not case sensitive).

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

**Errors:**
- `404` community not found

Response `200 OK`:
```json
{
  "id": "6b1e8dc73e569ac38e6c5329",
  "_id": "6b1e8dc73e569ac38e6c5329",
  "name": "pluto",
  "title": "pluto",
  "description": "Everything about the dwarf planet.",
  "avatar": "",
  "banner": "",
  "topics": [
    "Science"
  ],
  "createdBy": "6b1da635d66f043954ec329c",
  "createdAt": "2026-12-13T13:15:40.595Z",
  "membersCount": 5,
  "members": 5,
  "joined": true,
  "favorite": false,
  "role": "member",
  "isModerator": false,
  "openReportsCount": 0
}
```

Response `404 Community not found`:
```json
{
  "message": "Community not found."
}
```

### Create community

`POST /communities`

Creates a community. The creator becomes its moderator.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

Name: 3-21 letters, numbers or underscores. Description is required. Up to 3 topics. `avatar` and `banner` are optional image URLs.

**Errors:**
- `400` invalid name, description, topics or image
- `401` not logged in
- `409` name already taken

Request body:
```json
{
  "name": "postman_test",
  "title": "Postman Test",
  "description": "A community made from Postman",
  "topics": [
    "Technology"
  ],
  "avatar": "",
  "banner": ""
}
```

Response `201 Created`:
```json
{
  "id": "6b2a1c0e5f2d4a0012ab34d2",
  "_id": "6b2a1c0e5f2d4a0012ab34d2",
  "name": "postman_test",
  "title": "Postman Test",
  "description": "A community made from Postman",
  "avatar": "",
  "banner": "",
  "topics": [
    "Technology"
  ],
  "createdBy": "6b294b4e64a80ed820e3ffe8",
  "createdAt": "2026-12-13T13:15:40.595Z",
  "membersCount": 1,
  "members": 1,
  "joined": true,
  "favorite": false,
  "role": "moderator",
  "isModerator": true,
  "openReportsCount": 0
}
```

Response `409 Name taken`:
```json
{
  "message": "That community name is already taken."
}
```

### Get community posts

`GET /communities/:name/posts`

Posts of one community with the community info on top. Pinned posts come first for top/hot.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

**Errors:**
- `404` community not found

| Query param | Example | Meaning |
|---|---|---|
| `sort` | `new` | `new` (default), `top` or `hot` |
| `page` | `1` | Page number |
| `limit` | `10` | 1-50 (default 10) |
| `includeRemoved` | `true` | Moderators only: also show removed/pending posts |
| `status` | `pending` | Moderators with includeRemoved: `all`, `active`, `pending`, `removed`, `spam`, `reported` |

Response `200 OK`:
```json
{
  "community": {
    "id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "postFlairs": [],
    "membersCount": 5
  },
  "posts": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "type": "text",
      "flair": "",
      "poll": null,
      "authorId": "6b1da635d66f043954ec329c",
      "authorName": "fara7",
      "author": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7",
        "displayName": "fara7",
        "avatarUrl": null
      },
      "communityId": "6b1e8dc73e569ac38e6c5329",
      "community": "r/pluto",
      "communityName": "pluto",
      "upvotes": 3,
      "downvotes": 0,
      "commentsCount": 1,
      "userVote": 0,
      "saved": false,
      "hidden": false,
      "status": "approved",
      "isLocked": false,
      "isPinned": false,
      "isNsfw": false,
      "isSpoiler": false,
      "createdAt": "2026-12-13T13:15:40.595Z",
      "updatedAt": "2026-12-13T13:15:40.595Z",
      "isRemoved": false,
      "edited": false,
      "reportCount": 0,
      "removalReason": ""
    }
  ],
  "sort": "new",
  "page": 1,
  "limit": 10,
  "totalPages": 1,
  "totalPosts": 1,
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  },
  "isModerator": false
}
```

### Get community moderators

`GET /communities/:name/moderators`

The moderators of a community. The creator is listed with role `creator`.

**Auth:** none. Public endpoint.

**Errors:**
- `404` community not found

Response `200 OK`:
```json
{
  "moderators": [
    {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null,
      "role": "creator"
    }
  ]
}
```

### Community health check

`GET /communities/:name/health`

Quick check that the community exists and the database is connected, with the response time.

**Auth:** none. Public endpoint.

**Errors:**
- `404` community not found
- `503` database not connected

Response `200 OK`:
```json
{
  "ok": true,
  "status": "reachable",
  "community": "pluto",
  "dbConnected": true,
  "latencyMs": 41,
  "checkedAt": "2026-12-13T13:15:40.595Z"
}
```

## Memberships

Joining, leaving and favoriting communities. Every request needs a token.

### Join community

`POST /memberships/join`

Joins a community. Joining twice is safe.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid communityId
- `401` not logged in
- `404` community not found

Request body:
```json
{
  "communityId": "{{communityId}}"
}
```

Response `201 Created`:
```json
{
  "id": "6b1e8dc73e569ac38e6c5329",
  "_id": "6b1e8dc73e569ac38e6c5329",
  "name": "pluto",
  "title": "pluto",
  "description": "Everything about the dwarf planet.",
  "avatar": "",
  "banner": "",
  "topics": [
    "Science"
  ],
  "createdBy": "6b1da635d66f043954ec329c",
  "createdAt": "2026-12-13T13:15:40.595Z",
  "membersCount": 5,
  "members": 5,
  "joined": true,
  "favorite": false,
  "role": "member",
  "isModerator": false,
  "openReportsCount": 0
}
```

Response `400 Invalid id`:
```json
{
  "message": "Invalid communityId."
}
```

### Leave community

`POST /memberships/unjoin`

Leaves a community. Not allowed while you are banned or muted there, because leaving would erase the ban.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid communityId
- `401` not logged in
- `403` you are banned or muted in this community
- `404` community not found

Request body:
```json
{
  "communityId": "{{communityId}}"
}
```

Response `200 OK`:
```json
{
  "id": "6b1e8dc73e569ac38e6c5329",
  "_id": "6b1e8dc73e569ac38e6c5329",
  "name": "pluto",
  "title": "pluto",
  "description": "Everything about the dwarf planet.",
  "avatar": "",
  "banner": "",
  "topics": [
    "Science"
  ],
  "createdBy": "6b1da635d66f043954ec329c",
  "createdAt": "2026-12-13T13:15:40.595Z",
  "membersCount": 4,
  "members": 4,
  "joined": false,
  "favorite": false,
  "isModerator": false,
  "openReportsCount": 0
}
```

Response `403 Banned`:
```json
{
  "message": "You cannot leave this community while you are banned or muted in it."
}
```

### Check membership

`GET /memberships/check`

Says if the user joined the community and marked it as favorite.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid communityId
- `401` not logged in

| Query param | Example | Meaning |
|---|---|---|
| `communityId` | `{{communityId}}` | Community id |

Response `200 OK`:
```json
{
  "isMember": true,
  "isFavorite": false
}
```

### Get my memberships

`GET /memberships/joined`

Communities the user joined.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

### Toggle favorite

`POST /memberships/favorite/:communityId`

Turns favorite on or off for a joined community.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid communityId
- `401` not logged in
- `404` you have not joined this community

Response `200 OK`:
```json
{
  "favorite": true
}
```

Response `404 Not a member`:
```json
{
  "message": "Membership not found."
}
```

## Moderation

Tools for community moderators. The community comes from `:name` (variable `communityName`). Every request needs a token from a moderator or the creator of that community, otherwise it returns 403.

### Update community settings

`PATCH /communities/:name`

Changes the title, description, avatar, banner or topics of the community.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

Request body:
```json
{
  "title": "Pluto Fans",
  "description": "Everything about the dwarf planet."
}
```

Response `200 OK`:
```json
{
  "community": {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "Pluto Fans",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
}
```

Response `403 Not a moderator`:
```json
{
  "message": "Moderator access required"
}
```

### Add moderator

`POST /communities/:name/moderators`

Makes a user a moderator. Send `username` or `userId`.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` user not found

Request body:
```json
{
  "username": "{{username}}"
}
```

Response `200 OK`:
```json
{
  "message": "Moderator added",
  "membership": {
    "_id": "6b2a1c0e5f2d4a0012ab34d1",
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "userId": "6b1da635d66f043954ec329c",
    "role": "moderator",
    "isBanned": false,
    "isMuted": false,
    "warningsCount": 0,
    "joinedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `403 Not a moderator`:
```json
{
  "message": "Moderator access required"
}
```

### Remove moderator

`DELETE /communities/:name/moderators/:userId`

Turns a moderator back into a normal member. The creator cannot be removed.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid userId or trying to remove the creator
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` that user is not a moderator

Response `200 OK`:
```json
{
  "message": "Moderator removed",
  "membership": {
    "_id": "6b2a1c0e5f2d4a0012ab34d1",
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "userId": "6b1da635d66f043954ec329c",
    "role": "member",
    "isBanned": false,
    "isMuted": false,
    "warningsCount": 0,
    "joinedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `400 Creator`:
```json
{
  "message": "Cannot remove community creator"
}
```

### Remove post

`PATCH /communities/:name/posts/:postId/remove`

Removes a post from the community (it can be restored later). Logged in the mod log.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid postId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` post not in this community

Request body:
```json
{
  "reason": "Off topic"
}
```

Response `200 OK`:
```json
{
  "message": "Post removed",
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "type": "text",
    "flair": "",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "removed",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "isRemoved": true,
    "removalReason": "Off topic",
    "removedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `403 Not a moderator`:
```json
{
  "message": "Moderator access required"
}
```

### Remove post (DELETE)

`DELETE /communities/:name/posts/:postId`

Same as "Remove post", using DELETE. The post is hidden, not erased.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid postId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` post not in this community

Request body:
```json
{
  "reason": "Off topic"
}
```

Response `200 OK`:
```json
{
  "message": "Post removed",
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "type": "text",
    "flair": "",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "removed",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "isRemoved": true,
    "removalReason": "Off topic",
    "removedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

### Restore post

`PATCH /communities/:name/posts/:postId/restore`

Brings back a removed post and marks it approved.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid postId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` post not in this community

Response `200 OK`:
```json
{
  "message": "Post restored",
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "type": "text",
    "flair": "",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "approved",
    "isLocked": false,
    "isPinned": false,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

### Remove comment

`PATCH /communities/:name/comments/:commentId/remove`

Removes a comment in the community.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid commentId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` comment not found or not in this community

Request body:
```json
{
  "reason": "Rude"
}
```

Response `200 OK`:
```json
{
  "message": "Comment removed",
  "comment": {
    "_id": "6b1da8fe2f0e18fb63f7bf37",
    "postId": "6b1e9a7c4359b58e26a2ab59",
    "authorId": {
      "_id": "6b294b4e64a80ed820e3ffe8",
      "username": "chucky",
      "displayName": "chucky",
      "avatarUrl": null
    },
    "parentCommentId": null,
    "content": "Random forest is great for this.",
    "isDeleted": false,
    "isRemoved": true,
    "status": "active",
    "editedAt": null,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "removalReason": "Rude",
    "removedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

### Remove comment (DELETE)

`DELETE /communities/:name/comments/:commentId`

Same as "Remove comment", using DELETE.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid commentId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` comment not found or not in this community

Request body:
```json
{
  "reason": "Rude"
}
```

Response `200 OK`:
```json
{
  "message": "Comment removed",
  "comment": {
    "_id": "6b1da8fe2f0e18fb63f7bf37",
    "postId": "6b1e9a7c4359b58e26a2ab59",
    "authorId": {
      "_id": "6b294b4e64a80ed820e3ffe8",
      "username": "chucky",
      "displayName": "chucky",
      "avatarUrl": null
    },
    "parentCommentId": null,
    "content": "Random forest is great for this.",
    "isDeleted": false,
    "isRemoved": true,
    "status": "active",
    "editedAt": null,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "removalReason": "Rude",
    "removedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

### Get community analytics

`GET /communities/:name/analytics`

Numbers for the mod dashboard: posts, comments, votes, page views, reports and a daily timeline.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

| Query param | Example | Meaning |
|---|---|---|
| `range` | `30d` | `7d`, `30d` (default) or `all` |

Response `200 OK`:
```json
{
  "range": "7d",
  "healthStatus": "Healthy & Interactive",
  "kpis": {
    "totalPosts": 4,
    "totalComments": 9,
    "totalVotes": 12,
    "totalPageViews": 30,
    "interactionRate": 5.25,
    "activeMembers": 5,
    "pendingReports": 1,
    "avgResolutionHours": 2.5,
    "resolvedReportsCount": 3
  },
  "moderationBreakdown": [
    {
      "name": "Active",
      "value": 2,
      "color": "#3b82f6"
    },
    {
      "name": "Approved",
      "value": 1,
      "color": "#16a34a"
    },
    {
      "name": "Removed",
      "value": 1,
      "color": "#ef4444"
    },
    {
      "name": "Spam",
      "value": 0,
      "color": "#f97316"
    }
  ],
  "timeline": [
    {
      "date": "2026-12-13",
      "posts": 1,
      "comments": 3,
      "views": 6
    }
  ]
}
```

Response `403 Not a moderator`:
```json
{
  "message": "Moderator access required"
}
```

### Get mod queue

`GET /communities/:name/mod/queue`

Posts and comments that need a moderator, with author info and reports.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

| Query param | Example | Meaning |
|---|---|---|
| `tab` | `reported` | `reported` (default), `removed`, `edited`, `unmoderated` or `pending` |

Response `200 OK`:
```json
{
  "tab": "reported",
  "items": [
    {
      "targetType": "post",
      "targetId": "6b1e9a7c4359b58e26a2ab59",
      "status": "active",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "createdAt": "2026-12-13T13:15:40.595Z",
      "editedAt": null,
      "removalReason": "",
      "isLocked": false,
      "isPinned": false,
      "isNsfw": false,
      "isSpoiler": false,
      "flair": "",
      "autoFlagged": false,
      "autoFlagReason": "",
      "reportCount": 1,
      "reports": [
        {
          "id": "6b2a1c0e5f2d4a0012ab34d0",
          "reason": "Spam",
          "details": "",
          "reporter": "chucky",
          "createdAt": "2026-12-13T13:15:40.595Z"
        }
      ],
      "author": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7",
        "displayName": "fara7",
        "avatarUrl": null,
        "karma": 0,
        "accountAgeDays": 9,
        "warningsCount": 0,
        "isBanned": false,
        "isMuted": false,
        "userFlair": "",
        "isApprovedContributor": false
      }
    }
  ],
  "counts": {
    "reported": 1,
    "pending": 0
  }
}
```

### Mod queue action

`POST /communities/:name/mod/queue/action`

Applies one action to one or more items from the queue.

**Auth:** required, and you must be a moderator (or the creator) of the community.

`action`: `approve`, `remove`, `spam`, `lock`, `unlock` or `ignore_reports`. `reason` (or a `removalReasonId` from the settings) is optional. Removing a post with a reason also adds a removal notice comment. Items that are not in this community are skipped, so `processed` only counts items of this community.

**Errors:**
- `400` invalid action or no items
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

Request body:
```json
{
  "items": [
    {
      "targetType": "post",
      "targetId": "{{postId}}"
    }
  ],
  "action": "approve",
  "reason": ""
}
```

Response `200 OK`:
```json
{
  "processed": 1,
  "action": "approve"
}
```

Response `400 Invalid action`:
```json
{
  "message": "Invalid moderation action."
}
```

### Update post controls

`PATCH /communities/:name/mod/posts/:postId/controls`

Pins, locks, marks NSFW/spoiler or changes the flair of a post. Send only what you want to change.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `400` invalid postId
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` post not in this community

Request body:
```json
{
  "isPinned": true,
  "isLocked": false,
  "isNsfw": false,
  "isSpoiler": false,
  "flair": "News"
}
```

Response `200 OK`:
```json
{
  "post": {
    "id": "6b1e9a7c4359b58e26a2ab59",
    "title": "regression",
    "content": "regression is a machine learning technique ex random forest",
    "type": "text",
    "flair": "News",
    "poll": null,
    "authorId": "6b1da635d66f043954ec329c",
    "authorName": "fara7",
    "author": {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null
    },
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "community": "r/pluto",
    "communityName": "pluto",
    "upvotes": 3,
    "downvotes": 0,
    "commentsCount": 1,
    "userVote": 0,
    "saved": false,
    "hidden": false,
    "status": "approved",
    "isLocked": false,
    "isPinned": true,
    "isNsfw": false,
    "isSpoiler": false,
    "createdAt": "2026-12-13T13:15:40.595Z",
    "updatedAt": "2026-12-13T13:15:40.595Z"
  }
}
```

### Get community members

`GET /communities/:name/mod/users`

All members with their role, ban/mute state, flair and warnings. With `q`, also searches all users to add.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

| Query param | Example | Meaning |
|---|---|---|
| `q` | `fara` | Search text for usernames |

Response `200 OK`:
```json
{
  "members": [
    {
      "userId": "6b1da635d66f043954ec329c",
      "username": "fara7",
      "displayName": "fara7",
      "avatarUrl": null,
      "karma": 0,
      "accountAgeDays": 9,
      "role": "member",
      "isApprovedContributor": false,
      "isBanned": false,
      "banType": null,
      "banExpiresAt": null,
      "banReason": "",
      "isMuted": false,
      "muteExpiresAt": null,
      "muteReason": "",
      "userFlair": "",
      "warningsCount": 0
    }
  ],
  "searchResults": []
}
```

### Moderate user

`POST /communities/:name/mod/users/:userId/action`

Bans, mutes or changes a member.

**Auth:** required, and you must be a moderator (or the creator) of the community.

`action`: `ban_temp` (uses `days`, 1-365, default 7), `ban_perm`, `unban`, `mute` (uses `days`, default 3), `unmute`, `approve_contributor`, `remove_contributor`, `set_flair` (uses `flair`). Banning hides the user's posts in the community; unbanning brings them back.

**Errors:**
- `400` invalid userId or action
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found
- `404` user not found

Request body:
```json
{
  "action": "mute",
  "reason": "Spamming",
  "days": 3
}
```

Response `200 OK`:
```json
{
  "membership": {
    "_id": "6b2a1c0e5f2d4a0012ab34d1",
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "userId": "6b1da635d66f043954ec329c",
    "role": "member",
    "isBanned": false,
    "isMuted": true,
    "warningsCount": 0,
    "joinedAt": "2026-12-13T13:15:40.595Z",
    "muteExpiresAt": "2026-12-13T13:15:40.595Z",
    "muteReason": "Spamming"
  }
}
```

### Get mod settings

`GET /communities/:name/mod/settings`

Rules, removal reasons, flairs, post approval and safety filters of the community.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

Response `200 OK`:
```json
{
  "requirePostApproval": true,
  "rules": [
    {
      "title": "Be kind",
      "description": "No insults."
    }
  ],
  "removalReasons": [
    {
      "id": "spam",
      "title": "Spam",
      "message": "This post is spam."
    }
  ],
  "postFlairs": [
    "Discussion",
    "Question"
  ],
  "userFlairs": [
    "Member"
  ],
  "safetyFilters": {
    "bannedWords": [
      "scam"
    ],
    "minAccountAgeDays": 0,
    "minKarma": 0,
    "action": "flag"
  }
}
```

### Update mod settings

`PATCH /communities/:name/mod/settings`

Changes any of: `requirePostApproval`, `rules`, `removalReasons`, `postFlairs`, `userFlairs`, `safetyFilters`. Send only what you want to change.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

Request body:
```json
{
  "requirePostApproval": false,
  "safetyFilters": {
    "bannedWords": [
      "scam"
    ],
    "minAccountAgeDays": 0,
    "minKarma": 0,
    "action": "flag"
  }
}
```

Response `200 OK`:
```json
{
  "requirePostApproval": false,
  "rules": [
    {
      "title": "Be kind",
      "description": "No insults."
    }
  ],
  "removalReasons": [
    {
      "id": "spam",
      "title": "Spam",
      "message": "This post is spam."
    }
  ],
  "postFlairs": [
    "Discussion",
    "Question"
  ],
  "userFlairs": [
    "Member"
  ],
  "safetyFilters": {
    "bannedWords": [
      "scam"
    ],
    "minAccountAgeDays": 0,
    "minKarma": 0,
    "action": "flag"
  }
}
```

### Get mod log

`GET /communities/:name/mod/logs`

History of moderator (and AutoMod) actions, newest first.

**Auth:** required, and you must be a moderator (or the creator) of the community.

**Errors:**
- `401` not logged in
- `403` you are not a moderator of this community
- `404` community not found

| Query param | Example | Meaning |
|---|---|---|
| `page` | `1` | Page number |
| `limit` | `25` | 1-50 (default 25) |
| `action` | `remove_post` | Only this action |

Response `200 OK`:
```json
{
  "logs": [
    {
      "id": "6b2a1c0e5f2d4a0012ab34d3",
      "action": "remove_post",
      "targetType": "post",
      "targetId": "6b1e9a7c4359b58e26a2ab59",
      "targetLabel": "regression",
      "reason": "Off topic",
      "moderator": "fara7",
      "createdAt": "2026-12-13T13:15:40.595Z"
    }
  ],
  "page": 1,
  "totalPages": 1,
  "total": 1
}
```

## Search

Search users, communities and posts. Matching is by text, not case sensitive.

### Search everything

`GET /search`

Searches users, communities and posts at once (20 of each at most). An empty `q` returns empty lists.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

| Query param | Example | Meaning |
|---|---|---|
| `q` | `regression` | Search text |

Response `200 OK`:
```json
{
  "users": [],
  "communities": [],
  "posts": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "content": "regression is a machine learning technique ex random forest",
      "authorId": "6b1da635d66f043954ec329c",
      "authorName": "fara7",
      "community": "r/pluto",
      "upvotes": 3,
      "commentsCount": 1,
      "createdAt": "2026-12-13T13:15:40.595Z"
    }
  ]
}
```

### Search users

`GET /search/users`

Users whose username or display name contains `q` (max 20).

**Auth:** none. Public endpoint.

| Query param | Example | Meaning |
|---|---|---|
| `q` | `fara` | Search text |

Response `200 OK`:
```json
[
  {
    "id": "6b1da635d66f043954ec329c",
    "username": "fara7",
    "displayName": "fara7",
    "avatar": "",
    "avatarUrl": "",
    "bio": "",
    "karma": 0,
    "createdAt": "2026-12-13T13:15:40.595Z"
  }
]
```

### Search communities

`GET /search/communities`

Communities whose name or title contains `q`. A leading `r/` is ignored.

**Auth:** optional. Works without a token; with a token the response also has your vote / joined state.

| Query param | Example | Meaning |
|---|---|---|
| `q` | `pluto` | Search text |

Response `200 OK`:
```json
[
  {
    "id": "6b1e8dc73e569ac38e6c5329",
    "_id": "6b1e8dc73e569ac38e6c5329",
    "name": "pluto",
    "title": "pluto",
    "description": "Everything about the dwarf planet.",
    "avatar": "",
    "banner": "",
    "topics": [
      "Science"
    ],
    "createdBy": "6b1da635d66f043954ec329c",
    "createdAt": "2026-12-13T13:15:40.595Z",
    "membersCount": 5,
    "members": 5,
    "joined": true,
    "favorite": false,
    "role": "member",
    "isModerator": false,
    "openReportsCount": 0
  }
]
```

## Drafts

Unfinished posts saved by the user. Create draft saves the new id in `draftId`. Every request needs a token.

### Get my drafts

`GET /drafts`

The user's drafts, last edited first.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in
- `500` could not load drafts

Response `200 OK`:
```json
[
  {
    "id": "6b2a1c0e5f2d4a0012ab34cd",
    "title": "My unfinished post",
    "content": "Still writing...",
    "community": "r/pluto",
    "updatedAt": "2026-12-13T13:15:40.595Z",
    "flair": "",
    "type": "text",
    "linkUrl": "",
    "imageData": "",
    "imageAlt": "",
    "pollOptions": []
  }
]
```

### Create draft

`POST /drafts`

Saves a draft. All fields are optional, same fields as a post.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in
- `500` could not create draft

Request body:
```json
{
  "title": "My unfinished post",
  "content": "Still writing...",
  "community": "r/pluto",
  "type": "text"
}
```

Response `201 Created`:
```json
{
  "id": "6b2a1c0e5f2d4a0012ab34cd",
  "title": "My unfinished post",
  "content": "Still writing...",
  "community": "r/pluto",
  "updatedAt": "2026-12-13T13:15:40.595Z",
  "flair": "",
  "type": "text",
  "linkUrl": "",
  "imageData": "",
  "imageAlt": "",
  "pollOptions": []
}
```

### Update draft

`PUT /drafts/:draftId`

Changes the fields you send. Only your own drafts.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid draft id
- `401` not logged in
- `404` draft not found

Request body:
```json
{
  "title": "My almost finished post",
  "content": "Nearly done."
}
```

Response `200 OK`:
```json
{
  "id": "6b2a1c0e5f2d4a0012ab34cd",
  "title": "My almost finished post",
  "content": "Nearly done.",
  "community": "r/pluto",
  "updatedAt": "2026-12-13T13:15:40.595Z",
  "flair": "",
  "type": "text",
  "linkUrl": "",
  "imageData": "",
  "imageAlt": "",
  "pollOptions": []
}
```

Response `404 Draft not found`:
```json
{
  "message": "Draft not found"
}
```

### Delete draft

`DELETE /drafts/:draftId`

Deletes one of your drafts.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid draft id
- `401` not logged in
- `404` draft not found

Response `200 OK`:
```json
{
  "message": "Draft deleted successfully"
}
```

Response `404 Draft not found`:
```json
{
  "message": "Draft not found"
}
```

## Custom Feeds

A custom feed is a named list of communities. Use its id with `GET /posts?customFeedId=...`. Create saves the id in `feedId`. Every request needs a token.

### Get my custom feeds

`GET /custom-feeds`

The user's custom feeds, sorted by name.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "feeds": [
    {
      "id": "6b2a1c0e5f2d4a0012ab34ce",
      "name": "Space stuff",
      "communityIds": [
        "6b1e8dc73e569ac38e6c5329"
      ]
    }
  ]
}
```

### Create custom feed

`POST /custom-feeds`

Creates a feed with a name (max 50 chars) and 1-50 community ids.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid name or community ids
- `401` not logged in

Request body:
```json
{
  "name": "Space stuff",
  "communityIds": [
    "{{communityId}}"
  ]
}
```

Response `201 Created`:
```json
{
  "feed": {
    "id": "6b2a1c0e5f2d4a0012ab34ce",
    "name": "Space stuff",
    "communityIds": [
      "6b1e8dc73e569ac38e6c5329"
    ]
  }
}
```

Response `400 No communities`:
```json
{
  "message": "Choose between 1 and 50 communities."
}
```

### Update custom feed

`PATCH /custom-feeds/:feedId`

Replaces the name and communities of a feed. Send both fields.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid id, name or community ids
- `401` not logged in
- `404` feed not found

Request body:
```json
{
  "name": "Space and science",
  "communityIds": [
    "{{communityId}}"
  ]
}
```

Response `200 OK`:
```json
{
  "feed": {
    "id": "6b2a1c0e5f2d4a0012ab34ce",
    "name": "Space and science",
    "communityIds": [
      "6b1e8dc73e569ac38e6c5329"
    ]
  }
}
```

Response `404 Feed not found`:
```json
{
  "message": "Feed not found."
}
```

### Delete custom feed

`DELETE /custom-feeds/:feedId`

Deletes a feed.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid id
- `401` not logged in
- `404` feed not found

Response `204 No Content`:

(no body)

Response `404 Feed not found`:
```json
{
  "message": "Feed not found."
}
```

## Notifications

Notifications are built from real data: upvotes and comments on your posts, replies to your comments, new messages and moderator reports. Every request needs a token.

### Get notifications

`GET /notifications`

The latest 50 notifications, newest first, each with `read`.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

`type` is `upvote`, `comment`, `reply`, `message` or `mod_report`.

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "notifications": [
    {
      "id": "upvote-6b2a1c0e5f2d4a0012ab34d0",
      "type": "upvote",
      "text": "u/fara7 upvoted your post \"My first post\"",
      "community": "r/pluto",
      "link": "/post/6b1e9a7c4359b58e26a2ab59",
      "createdAt": "2026-12-13T13:15:40.595Z",
      "read": false
    }
  ]
}
```

### Mark all as read

`POST /notifications/read-all`

Marks every notification as read.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "message": "All notifications marked as read"
}
```

### Mark one as read

`POST /notifications/:id/read`

Marks one notification as read. Use the `id` from "Get notifications".

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "message": "Notification marked as read"
}
```

## Chat

Private messages between two users. The chat page calls these endpoints every few seconds to show new messages. `:recipientId` uses the `userId` variable. Every request needs a token.

### Get chat list

`GET /chat`

Everyone you can message, plus your recent conversations with their last message.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `401` not logged in

Response `200 OK`:
```json
{
  "recipients": [
    {
      "id": "6b1da635d66f043954ec329c",
      "username": "fara7"
    }
  ],
  "recent": [
    {
      "recipient": {
        "id": "6b1da635d66f043954ec329c",
        "username": "fara7"
      },
      "lastMessage": {
        "id": "6b2a1c0e5f2d4a0012ab34cf",
        "authorId": "6b294b4e64a80ed820e3ffe8",
        "recipientId": "6b1da635d66f043954ec329c",
        "text": "Hi! Nice post.",
        "createdAt": "2026-12-13T13:15:40.595Z"
      }
    }
  ]
}
```

### Get messages with user

`GET /chat/:recipientId`

The last 50 messages with one user, oldest first. To load older ones, send `before` = the `nextBefore` value.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

**Errors:**
- `400` invalid user (or yourself) or invalid cursor
- `401` not logged in
- `404` user not found

| Query param | Example | Meaning |
|---|---|---|
| `before` | `` | Message id from `nextBefore`, to load older messages |

Response `200 OK`:
```json
{
  "messages": [
    {
      "id": "6b2a1c0e5f2d4a0012ab34cf",
      "authorId": "6b294b4e64a80ed820e3ffe8",
      "recipientId": "6b1da635d66f043954ec329c",
      "text": "Hi! Nice post.",
      "createdAt": "2026-12-13T13:15:40.595Z"
    }
  ],
  "nextBefore": null
}
```

Response `404 User not found`:
```json
{
  "message": "Chat recipient not found."
}
```

### Send message

`POST /chat/:recipientId`

Sends a message (max 1000 characters).

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

`clientId` is a random id made by the app (12-80 letters, numbers or dashes) so the same message is not saved twice if it is sent again. `{{$guid}}` makes a new one each time.

**Errors:**
- `400` empty or too long text, bad clientId, or messaging yourself
- `401` not logged in
- `404` user not found
- `409` clientId already used for another message

Request body:
```json
{
  "text": "Hi! Nice post.",
  "clientId": "{{$guid}}"
}
```

Response `201 Created`:
```json
{
  "message": {
    "id": "6b2a1c0e5f2d4a0012ab34cf",
    "authorId": "6b294b4e64a80ed820e3ffe8",
    "recipientId": "6b1da635d66f043954ec329c",
    "text": "Hi! Nice post.",
    "createdAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `400 Invalid message`:
```json
{
  "message": "Enter a message up to 1,000 characters."
}
```

## Reports

Reporting content to moderators.

### Report post or comment

`POST /reports`

Reports a post or a comment. The community moderators get a notification.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

`targetType` is `post` or `comment`. `reason` is required (max 200 chars), `details` is optional (max 1000).

**Errors:**
- `400` invalid targetType, targetId or missing reason
- `401` not logged in
- `404` post or comment not found

Request body:
```json
{
  "targetType": "comment",
  "targetId": "{{commentId}}",
  "reason": "Harassment",
  "details": ""
}
```

Response `201 Created`:
```json
{
  "report": {
    "_id": "6b2a1c0e5f2d4a0012ab34d0",
    "communityId": "6b1e8dc73e569ac38e6c5329",
    "targetType": "comment",
    "targetId": "6b1da8fe2f0e18fb63f7bf37",
    "reporterId": "6b294b4e64a80ed820e3ffe8",
    "reason": "Harassment",
    "details": "",
    "status": "open",
    "createdAt": "2026-12-13T13:15:40.595Z"
  }
}
```

Response `404 Comment not found`:
```json
{
  "message": "Comment not found."
}
```

## AI

Features that use Google Gemini. Both need a token and are rate limited per user.

### Summarize post

`POST /posts/:postId/summarize`

Uses Gemini to write a short summary of a post and its comments.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

Limit: 5 summaries per minute per user.

**Errors:**
- `400` invalid postId
- `401` not logged in
- `404` post not found
- `429` too many summaries
- `500` Gemini failed

Response `200 OK`:
```json
{
  "summary": "The post explains that regression is a machine learning technique and gives random forest as an example. Commenters agree it works well."
}
```

Response `429 Too many`:
```json
{
  "message": "Too many summaries. Please wait a minute."
}
```

### Ask chatbot

`POST /chatbot`

Asks the AI assistant a question. It finds the most related posts (RAG with Gemini embeddings stored in MongoDB) and answers using them, with the posts as `sources`.

**Auth:** required. Send `Authorization: Bearer <token>` (the collection does this for you after Login).

Limit: 10 questions per minute per user.

**Errors:**
- `400` empty question
- `401` not logged in
- `429` too many questions
- `500` could not generate an answer

Request body:
```json
{
  "question": "What do people say about regression?"
}
```

Response `200 OK`:
```json
{
  "answer": "Users describe regression as a machine learning technique, with random forest given as an example.",
  "sources": [
    {
      "id": "6b1e9a7c4359b58e26a2ab59",
      "title": "regression",
      "community": "r/pluto"
    }
  ]
}
```

Response `400 Empty question`:
```json
{
  "message": "Please provide a valid question."
}
```
