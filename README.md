# Reddit Clone

A full-stack Reddit clone built for the Web Development (Fall 2026) course. Users can create communities, post, comment, vote, chat, moderate, and use two AI features (post summaries and a chatbot).

| | |
|---|---|
| **Live site** | https://reddit-clone-henna.vercel.app/ |
| **Repository** | https://github.com/hhhxnnnahhh/Reddit-Clone |
| **API documentation** | [Published on Postman](https://documenter.getpostman.com/view/57073613/2sBYPzVAVg), [`docs/API.md`](docs/API.md) and the [Postman collection](docs/postman/Reddit-Clone-API.postman_collection.json) |
| **Report** | [`docs/REPORT.pdf`](docs/REPORT.pdf) |

## Features

**Core requirements:** register and log in, view and edit profile, create / join / leave communities, create posts, community and home feeds, upvote and downvote (one vote per user, safe under simultaneous requests), nested comments and replies, search for communities and users, sorting and pagination, edit and delete own posts and comments, community moderation.

**AI:** one-click post summaries and a chatbot that answers from the posts on the site (Gemini).

**Extras:** private chat, notifications, drafts (text, link, image, poll), custom feeds, saved and hidden posts, viewing history, moderator dashboard (queue, analytics, user management, rules, flairs, safety filters, mod log), light and dark mode.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS, axios, Recharts |
| Backend | Node.js, Express 5, Mongoose, JWT authentication, bcrypt, helmet, rate limiting |
| Database | MongoDB Atlas |
| AI | Google Gemini (summaries, embeddings, chatbot); vectors are stored in MongoDB |
| Deployment | Vercel (frontend), Railway (backend), MongoDB Atlas (database) |

## Run it locally

You need Node.js 20+ and a MongoDB database (a free MongoDB Atlas cluster works).

**1. Backend**

```bash
cd backend
npm ci
cp .env.example .env     # then fill in the values below
npm run dev              # runs on http://localhost:5001
```

| Variable | Meaning |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | any long random text, used to sign login tokens |
| `GEMINI_API_KEY` | free key from https://aistudio.google.com/apikey (AI features) |
| `PORT` | keep `5001` (the frontend proxy expects it) |
| `FRONTEND_URL` | only needed when deployed: the website address allowed to call the API |

**2. Frontend**

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev              # http://localhost:5173
```

`npm run build` creates the production build. `npm run lint` runs the linter.

## Project structure

```
backend/
  server.js        Express app and route mounting
  routes/          one file per feature (auth, posts, comments, communities, chat, ...)
  models/          Mongoose schemas (14 collections)
  middleware/      requireAuth, optionalAuth, requireModerator, rateLimit
  services/        ban expiry, karma, summaries, community stats
  src/chatbot/     RAG chatbot (indexing, retrieval, answer generation)
frontend/src/
  features/        auth, communities, posts, notifications, settings, trophies
  pages/           route-level pages (feed, post, community, profile, search, chat, mod dashboard)
  shared/          navbar, sidebars, theme, API client
docs/              API documentation, Postman collection, schema diagrams, report
```

## API documentation

All 85 endpoints are documented in [`docs/API.md`](docs/API.md) with method, URL, authentication, request body, response and errors. Import [`docs/postman/Reddit-Clone-API.postman_collection.json`](docs/postman/Reddit-Clone-API.postman_collection.json) into Postman to try them: set the `baseUrl` variable, run **Auth → Login**, and the token is saved for the other requests.

## Database schema

MongoDB with 14 collections and 30 relationships.

![Entity relationships](docs/images/schema-relationships.png)

![Collections](docs/images/schema-collections.png)

## Team contributions

The team is three pairs. Each pair split the work between Member A and Member B.

| Member | Pair | What they built |
|---|---|---|
| **Omar Sherif Mohamed** (24P0019) | 1 – A | Authentication (register, login, JWT), account settings, trophies, navbar and user menu, light/dark theme, deployment (Vercel, Railway, Atlas), API documentation and Postman collection, security and bug fixes, code cleanup |
| **Sarah Ossama Hassan** (24P0054) | 1 – B | Profile page (overview, posts, comments) and profile stats, search (posts, users, communities), drafts (text, link, image, poll) with MongoDB storage |
| **Razan El Banna** (24P0001) | 2 – A | Explore communities, community search, create community (with optional images and presets), community details, join and leave, viewing history, popular communities sidebar |
| **Jana Haytham Karara** (24P0200) | 2 – B | Community post listing, sorting and pagination, moderator controls, removing posts and comments, upvoted and downvoted post lists, moderator dashboard (queue, analytics and health, user management, rules and removal reasons, flairs, safety filters, mod log) |
| **Farah Khaled** (24P0123) | 3 – A | Home feed, post cards with save and hide, sorting and pagination, create and edit post, saved posts, hidden posts, chat, notifications |
| **Hannah Moussa** (24P0089) | 3 – B | Post details page, voting system, comments and nested replies, edit and delete comments, AI post summary, AI chatbot (Gemini embeddings and retrieval), Postman tests |
