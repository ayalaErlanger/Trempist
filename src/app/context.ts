import { createContext, useContext } from 'react'
import type { DemoAction, DemoState } from '@/services/demoStore'

export interface DemoContextValue {
  state: DemoState
  user: DemoState['users'][number] | undefined
  activeCommunity: DemoState['communities'][number] | undefined
  dispatch: (action: DemoAction) => void
  authLoading: boolean
  serverError: string
  login: (email: string, password: string) => Promise<boolean>
  register: (input: {
    name: string
    email: string
    phone: string
    city: string
    password: string
    inviteCode: string
  }) => Promise<boolean>
  recover: (email: string) => Promise<boolean>
  logout: () => Promise<void>
  reset: () => void
  switchUser: (userId: string) => void
  canManage: (communityId: string) => boolean
  isMember: (communityId: string) => boolean
}

export const DemoContext = createContext<DemoContextValue | null>(null)

export function useDemo() {
  const context = useContext(DemoContext)
  if (!context) throw new Error('useDemo must be used inside DemoProvider')
  return context
}
