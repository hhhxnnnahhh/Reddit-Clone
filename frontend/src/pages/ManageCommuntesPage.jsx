import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CommunityMembership } from '../features/communities/CommunityCard';
import { useCommunities } from '../features/communities/useCommunities';
import { communityPath } from '../services/postStore';

export default function ManageCommunitiesPage() {
  const { communities, user, loading, error } = useCommunities();
  const joined = (community) => community.joined;
  const moderates = (community) => community.isModerator;
  const [filter, setFilter] = useState('all'); // 'all' | 'joined' | 'moderating'
  const [query, setQuery] = useState('');

  const filtered = communities.filter((c) => {
    const isJoined = joined(c);
    const isMod = moderates(c);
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
          { id: 'joined', label: `Joined (${communities.filter(joined).length})` },
          {
            id: 'moderating',
            label: `Moderating (${communities.filter(moderates).length})`,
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
          const isMod = moderates(community);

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

              <div className="flex flex-wrap items-center gap-2">
                {isMod && (
                  <Link
                    to={`/r/${encodeURIComponent(community.name)}/mod`}
                    className="inline-flex min-h-9 items-center rounded-lg border border-border px-3 text-sm font-semibold hover:bg-surface-hover"
                  >
                    Mod Dashboard
                  </Link>
                )}
                <CommunityMembership community={community} user={user} />
              </div>
            </div>
          );
        })}

        {loading && <p role="status">Loading communities...</p>}
        {error && <p role="alert">{error}</p>}
        {!loading && !error && !filtered.length && (
          <p className="rounded-xl border border-border p-4 text-center text-muted">
            No communities match this filter.
          </p>
        )}
      </div>
    </section>
  );
}
