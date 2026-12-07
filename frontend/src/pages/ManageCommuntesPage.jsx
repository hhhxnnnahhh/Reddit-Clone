import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePosts } from '../features/posts/usePosts';
import { communityPath, postAccountId, toggleCommunityMembership } from '../services/postStore';

export default function ManageCommunitiesPage() {
  const { communities, account, user } = usePosts();
  const [filter, setFilter] = useState('all'); // 'all' | 'joined' | 'moderating'
  const [query, setQuery] = useState('');
  const currentAccountId = postAccountId(user);

  const filtered = communities.filter((c) => {
    const isJoined = account.joined.includes(c.id);
    const isMod = Boolean(currentAccountId) && c.moderatorId === currentAccountId;
    if (filter === 'joined' && !isJoined) return false;
    if (filter === 'moderating' && !isMod) return false;
    if (query.trim() && !c.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <section className="mx-auto max-w-3xl space-y-5 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Manage Communities</h1>
          <p className="text-sm text-muted">View communities you joined or moderate.</p>
        </div>
        {user && (
          <Link
            to="/communities/create"
            className="rounded-lg bg-[var(--primary,#ff4500)] px-4 py-2 text-sm font-semibold text-white"
          >
            + Create Community
          </Link>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `All (${communities.length})` },
          { id: 'joined', label: `Joined (${account.joined.length})` },
          {
            id: 'moderating',
            label: `Moderating (${communities.filter((c) => currentAccountId && c.moderatorId === currentAccountId).length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={filter === tab.id}
            onClick={() => setFilter(tab.id)}
            className="rounded-full border border-border px-3 py-1.5 text-sm hover:bg-surface-hover aria-pressed:bg-surface-hover aria-pressed:font-semibold"
          >
            {tab.label}
          </button>
        ))}
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter communities..."
          className="ml-auto rounded-lg border border-border px-3 py-1.5 text-sm outline-none"
        />
      </div>

      <div className="space-y-3">
        {filtered.map((community) => {
          const isJoined = account.joined.includes(community.id);
          const isMod = Boolean(currentAccountId) && community.moderatorId === currentAccountId;

          return (
            <div
              key={community.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Link to={communityPath(community.name)} className="text-base font-bold hover:underline">
                    r/{community.name}
                  </Link>
                  {isMod && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-600">
                      Moderator
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted">{community.description}</p>
                <p className="mt-1 text-xs text-muted">{community.members.toLocaleString()} members</p>
              </div>

              {user && (
                <button
                  type="button"
                  onClick={() => toggleCommunityMembership(user, community.id)}
                  className="rounded-full border border-border px-4 py-1.5 text-sm font-semibold hover:bg-surface-hover"
                >
                  {isJoined ? 'Joined' : 'Join'}
                </button>
              )}
            </div>
          );
        })}

        {!filtered.length && (
          <p className="rounded-xl border border-border p-4 text-center text-muted">
            No communities match this filter.
          </p>
        )}
      </div>
    </section>
  );
}