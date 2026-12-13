import { createContext, useContext, type Dispatch } from 'react'
import type { DemoAction, DemoState } from '@/services/demoStore'

export interface DemoContextValue {
  state: DemoState
  user: DemoState['users'][number] | undefined
  activeCommunity: DemoState['communities'][number] | undefined
  dispatch: Dispatch<DemoAction>
  login: (email: string, password: string) => boolean
  register: (input: {
    name: string
    email: string
    phone: string
    city: string
    password: string
    inviteCode: string
  }) => boolean
  logout: () => void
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
