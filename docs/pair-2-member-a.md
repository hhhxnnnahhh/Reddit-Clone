# Pair 2 Member A  -  Communities and viewing history

## Run with Express and MongoDB

1. In `backend`, run `npm ci`. Copy `.env.example` to `.env`, then set `MONGO_URI` and `JWT_SECRET`. Keep `PORT=5001` for the Vite proxy.
2. Optional: run `node src/seeds/seedCommunities.js` from `backend` to add sample communities. It preserves existing communities.
3. Run `npm run dev` from `backend`.
4. In `frontend`, run `npm ci`. Copy `.env.example` to `.env.local` and run `npm run dev`.
5. Register or sign in through the app. A previous mock login has a different token, so sign out first if you were using demo mode.

The frontend keeps its existing mock mode when `VITE_USE_MOCKS` is unset. In a deployed environment, proxy `/api` to Express or set `VITE_API_URL` to the deployed API base URL.

## Verify the assigned flows

- Open Explore, switch a topic, and open a community from the results.
- Create a community. Verify that its detail page opens, that Leave is available, and that Manage Communities identifies the creator as a moderator.
- Search for the new name from global search and from Find Communities. Join or leave as another account and reload to verify persistence and member totals.
- Open posts while signed in. Open **History** from your user menu or your own profile. Reopen a post and check that it moves to the top. Clear History and reload to check it stays empty.
- The shared post editor still stores its demo posts in the browser. In live mode MongoDB stores their viewed IDs, and the browser that has those posts resolves them in History. MongoDB posts can be viewed across devices.

## Data relationships

```mermaid
erDiagram
  USER ||--o{ COMMUNITY : creates
  USER ||--o{ MEMBERSHIP : has
  COMMUNITY ||--o{ MEMBERSHIP : has
  COMMUNITY ||--o{ POST : contains
  USER ||--o{ VIEW_HISTORY_ENTRY : embeds
  POST o|--o{ VIEW_HISTORY_ENTRY : references
```

Membership has a unique index on `communityId` and `userId`. The community API derives counts from membership records, so retries do not increment a separate counter. The creator has moderator access through the existing team middleware. History stores up to 100 distinct viewed posts per user, most recent first, and replaces any earlier entry for the same post in one atomic update.
