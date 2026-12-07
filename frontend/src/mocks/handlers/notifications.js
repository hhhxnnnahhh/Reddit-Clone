import { http, HttpResponse } from 'msw'
import { getSavedUser } from '../../features/auth/authStorage'
import { getDemoNotifications, readNotifications } from '../../services/demoFeatures'
import { getPostAccount, getPostSnapshot, readPostData } from '../../services/postStore'

export const notificationHandlers = [
  http.get('/api/notifications', () => {
    const user = getSavedUser()
    const account = getPostAccount(readPostData(getPostSnapshot()), user)
    return HttpResponse.json({ notifications: getDemoNotifications(account, user) })
  }),

  http.post('/api/notifications/read-all', () => {
    const user = getSavedUser()
    if (!user) return HttpResponse.json({ message: 'Not logged in' }, { status: 401 })
    readNotifications(user)
    return HttpResponse.json({ success: true })
  }),
]
