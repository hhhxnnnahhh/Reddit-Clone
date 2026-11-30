import { authHandlers } from './auth'
import { meHandlers } from './me'
import { notificationHandlers } from './notifications'
import { userHandlers } from './users'

// Each feature adds its own handlers file here
export const handlers = [...authHandlers, ...meHandlers, ...notificationHandlers, ...userHandlers]
