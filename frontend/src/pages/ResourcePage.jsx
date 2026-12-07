import { Link, useParams } from 'react-router-dom'

const RESOURCE_CONTENT = {
  about: {
    title: 'About Reddit Clone',
    subtitle: 'Dive into anything — communities, conversations, and shared interests.',
    body: [
      'Reddit Clone is a community-driven platform where users create topic-based communities (subreddits), share posts, vote on content, and participate in threaded discussions.',
      'Built with React, Vite, Tailwind CSS, and an interactive mock/API data store.',
    ],
  },
  advertise: {
    title: 'Advertise on Reddit Clone',
    subtitle: 'Reach passionate, engaged communities.',
    body: [
      'Promote your projects, events, or developer tools directly within relevant interest groups.',
      'Target communities by topic such as Technology, Coding, Gaming, Art, or Science.',
    ],
  },
  'developer-platform': {
    title: 'Developer Platform',
    subtitle: 'Build bots, extensions, and community tools.',
    body: [
      'Explore our REST API endpoints for posts, communities, comments, voting, and user profiles.',
      'Use Mock Service Worker (MSW) mode locally for zero-backend frontend prototyping.',
    ],
  },
  'reddit-pro': {
    title: 'Reddit Pro (BETA)',
    subtitle: 'Community insights and engagement tools.',
    body: [
      'Track post performance, community growth, and audience engagement across your moderated subreddits.',
    ],
  },
  help: {
    title: 'Help Center',
    subtitle: 'Guides and FAQs for using Reddit Clone.',
    body: [
      '• Creating a post: Click "+ Create" or visit a community page and select "Create post".',
      '• Managing communities: Open "Manage Communities" in the left sidebar to join, leave, or moderate communities.',
      '• Saved & Hidden posts: Use the post menu (•••) to save posts for later or hide them from your feed.',
    ],
  },
  blog: {
    title: 'Reddit Clone Blog',
    subtitle: 'Product updates, release notes, and community highlights.',
    body: [
      'Latest Update (Phase 1 Polish): Added interactive mini-games, improved profile comment navigation, and full community management tools.',
    ],
  },
  careers: {
    title: 'Careers',
    subtitle: 'Help build the future of online communities.',
    body: [
      'We are a team of web developers building fast, accessible, and expressive social experiences.',
    ],
  },
  'best-of-reddit': {
    title: 'Best of Reddit Clone',
    subtitle: 'Top communities and standout discussions.',
    body: [
      'Browse our highest-voted threads on the Popular feed or discover new groups on the Explore page.',
    ],
  },
  rules: {
    title: 'Reddit Clone Rules',
    subtitle: 'Keep communities welcoming, safe, and constructive.',
    body: [
      '1. Remember the human — treat fellow community members with respect.',
      '2. Abide by community rules and stay on topic within each subreddit.',
      '3. Respect privacy — do not share personal or confidential information.',
      '4. Do not spam or manipulate votes.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How your data and preferences are handled.',
    body: [
      'Your theme preferences, recent communities, drafts, and local session state are stored securely in your browser storage.',
    ],
  },
  accessibility: {
    title: 'Accessibility Statement',
    subtitle: 'Committed to an inclusive web experience.',
    body: [
      'We support keyboard navigation, semantic ARIA labels, high-contrast dark/light themes, and responsive layouts across desktop and mobile devices.',
    ],
  },
}

export default function ResourcePage() {
  const { slug } = useParams()
  const page = RESOURCE_CONTENT[slug] || {
    title: 'Resource Information',
    subtitle: 'Reddit Clone Documentation',
    body: ['Select a topic from the left sidebar to learn more.'],
  }

  return (
    <section className="mx-auto max-w-3xl space-y-5 p-6">
      <header className="rounded-xl border border-border bg-surface p-6">
        <h1 className="text-2xl font-bold">{page.title}</h1>
        <p className="mt-1 text-sm text-muted">{page.subtitle}</p>
      </header>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-6 text-sm leading-relaxed">
        {page.body.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/"
          className="rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-surface-hover"
        >
          ← Back to Home Feed
        </Link>
        <Link
          to="/communities"
          className="rounded-lg bg-[var(--primary,#ff4500)] px-4 py-2 text-sm font-semibold text-white"
        >
          Explore Communities
        </Link>
      </div>
    </section>
  )
}