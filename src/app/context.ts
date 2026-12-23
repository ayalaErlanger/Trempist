import { createContext, useContext } from 'react'
import type { AppAction, AppState } from '@/services/types'

export interface AppContextValue {
  state: AppState
  user: AppState['users'][number] | undefined
  activeCommunity: AppState['communities'][number] | undefined
  /** True until the session and its data are known. */
  loading: boolean
  /** Set when the data could not be loaded at all. */
  loadError: string
  /** Resolves to true once the server accepted the change. */
  dispatch: (action: AppAction) => Promise<boolean>
  retry: () => void
  logout: () => Promise<void>
  canManage: (communityId: string) => boolean
  isMember: (communityId: string) => boolean
}

export const AppContext = createContext<AppContextValue | null>(null)

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider')
  return context
}
