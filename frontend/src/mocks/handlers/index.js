import { authHandlers } from './auth'
import { meHandlers } from './me'

// Each feature adds its own handlers file here
export const handlers = [...authHandlers, ...meHandlers]
