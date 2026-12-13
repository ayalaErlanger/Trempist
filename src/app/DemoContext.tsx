import { useEffect, useReducer, type ReactNode } from 'react'
import {
  canManageCommunity,
  demoReducer,
  isApprovedMember,
  loadDemoState,
  saveDemoState,
} from '@/services/demoStore'
import { DemoContext, type DemoContextValue } from './context'

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(demoReducer, undefined, loadDemoState)
  const user = state.users.find((item) => item.id === state.currentUserId)
  const activeCommunity = state.communities.find(
    (item) => item.id === state.activeCommunityId,
  )

  useEffect(() => {
    saveDemoState(state)
  }, [state])

  const value: DemoContextValue = {
    state,
    user,
    activeCommunity,
    dispatch,
    login: (email, password) => {
      const match = state.users.find(
        (item) =>
          item.email.toLowerCase() === email.trim().toLowerCase() &&
          item.password === password,
      )
      if (!match) return false
      dispatch({ type: 'switch-user', userId: match.id })
      return true
    },
    register: (input) => {
      const emailExists = state.users.some(
        (item) => item.email.toLowerCase() === input.email.trim().toLowerCase(),
      )
      const validCode = state.communities.some(
        (item) =>
          item.active &&
          item.inviteCode.toLowerCase() ===
            input.inviteCode.trim().toLowerCase(),
      )
      if (emailExists || !validCode) return false
      dispatch({ type: 'register', ...input })
      return true
    },
    logout: () => dispatch({ type: 'logout' }),
    reset: () => dispatch({ type: 'reset' }),
    switchUser: (userId) => dispatch({ type: 'switch-user', userId }),
    canManage: (communityId) =>
      Boolean(user && canManageCommunity(state, user.id, communityId)),
    isMember: (communityId) =>
      Boolean(user && isApprovedMember(state, user.id, communityId)),
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}
