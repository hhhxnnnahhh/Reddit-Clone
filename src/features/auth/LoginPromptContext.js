import { createContext, useContext } from 'react'

// The value is null on pages that have no LoginPromptProvider, so components can fall back to a plain login link
export const LoginPromptContext = createContext(null)

export function useLoginPrompt() {
  return useContext(LoginPromptContext)
}
