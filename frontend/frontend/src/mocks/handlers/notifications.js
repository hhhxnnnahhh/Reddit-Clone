import { http, HttpResponse } from 'msw'

const mockNotifications = [
  {
    id: 'n1',
    type: 'upvote',
    read: false,
    text: 'u/cool_dev upvoted your post "Best way to learn React?"',
    community: 'r/learnprogramming',
    time: '2 minutes ago',
    link: '/',
  },
  {
    id: 'n2',
    type: 'comment',
    read: false,
    text: 'u/sarah_codes commented on your post: "Have you tried the official docs?"',
    community: 'r/reactjs',
    time: '15 minutes ago',
    link: '/',
  },
  {
    id: 'n3',
    type: 'upvote',
    read: false,
    text: 'u/jsmaster upvoted your comment in r/webdev',
    community: 'r/webdev',
    time: '1 hour ago',
    link: '/',
  },
  {
    id: 'n4',
    type: 'mention',
    read: true,
    text: 'u/techguru mentioned you in r/programming: "as u/you said earlier..."',
    community: 'r/programming',
    time: '3 hours ago',
    link: '/',
  },
  {
    id: 'n5',
    type: 'comment',
    read: true,
    text: 'u/newbie123 replied to your comment in r/learnprogramming',
    community: 'r/learnprogramming',
    time: '5 hours ago',
    link: '/',
  },
  {
    id: 'n6',
    type: 'upvote',
    read: true,
    text: 'u/designfan upvoted your post "Dark mode tips for web apps"',
    community: 'r/web_design',
    time: '1 day ago',
    link: '/',
  },
  {
    id: 'n7',
    type: 'follow',
    read: true,
    text: 'u/awesome_user started following you',
    community: null,
    time: '2 days ago',
    link: '/',
  },
]

export const notificationHandlers = [
  http.get('/api/notifications', () => {
    return HttpResponse.json({ notifications: mockNotifications })
  }),

  http.post('/api/notifications/read-all', () => {
    return HttpResponse.json({ success: true })
  }),
]
