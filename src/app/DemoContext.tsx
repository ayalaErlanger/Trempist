import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  canManageCommunity,
  createInitialState,
  demoReducer,
  isApprovedMember,
  loadDemoState,
  saveDemoState,
  type DemoAction,
  type DemoState,
} from '@/services/demoStore'
import {
  executeSupabaseAction,
  loadSupabaseState,
} from '@/services/supabaseStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { DemoContext, type DemoContextValue } from './context'

function emptyServerState(): DemoState {
  return {
    ...createInitialState(),
    currentUserId: '',
    activeCommunityId: '',
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'שגיאה בלתי צפויה.'
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(() =>
    isSupabaseConfigured ? emptyServerState() : loadDemoState(),
  )
  const [sessionUser, setSessionUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [serverError, setServerError] = useState('')

  const refreshServerState = useCallback(async (user: User) => {
    try {
      const next = await loadSupabaseState(
        user.id,
        user.email ?? '',
        typeof user.user_metadata.name === 'string'
          ? user.user_metadata.name
          : '',
      )
      setState(next)
      setSessionUser(user)
      setServerError('')
    } catch (error) {
      setServerError(errorMessage(error))
    } finally {
      setAuthLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    let mounted = true
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return
      if (error) {
        setServerError(error.message)
        setAuthLoading(false)
      } else if (data.session) {
        void refreshServerState(data.session.user)
      } else {
        setAuthLoading(false)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      if (session) {
        setAuthLoading(true)
        void refreshServerState(session.user)
      } else {
        setSessionUser(null)
        setState(emptyServerState())
        setAuthLoading(false)
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [refreshServerState])

  useEffect(() => {
    if (!isSupabaseConfigured) saveDemoState(state)
  }, [state])

  const user = state.users.find((item) => item.id === state.currentUserId)
  const activeCommunity = state.communities.find(
    (item) => item.id === state.activeCommunityId,
  )

  const dispatch = (action: DemoAction) => {
    if (!isSupabaseConfigured) {
      setState((previous) => demoReducer(previous, action))
      return
    }

    if (action.type === 'set-community') {
      setState((previous) => demoReducer(previous, action))
      return
    }

    if (
      !sessionUser ||
      action.type === 'switch-user' ||
      action.type === 'logout' ||
      action.type === 'reset' ||
      action.type === 'register'
    ) {
      return
    }

    setServerError('')
    void executeSupabaseAction(action, sessionUser.id)
      .then(() => refreshServerState(sessionUser))
      .catch((error) => setServerError(errorMessage(error)))
  }

  const value: DemoContextValue = {
    state,
    user,
    activeCommunity,
    dispatch,
    authLoading,
    serverError,
    login: async (email, password) => {
      if (!isSupabaseConfigured || !supabase) {
        const match = state.users.find(
          (item) =>
            item.email.toLowerCase() === email.trim().toLowerCase() &&
            item.password === password,
        )
        if (!match) return false
        setState((previous) =>
          demoReducer(previous, {
            type: 'switch-user',
            userId: match.id,
          }),
        )
        return true
      }

      setServerError('')
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setServerError(error.message)
        return false
      }
      await refreshServerState(data.user)
      return true
    },
    register: async (input) => {
      if (!isSupabaseConfigured || !supabase) {
        const emailExists = state.users.some(
          (item) =>
            item.email.toLowerCase() === input.email.trim().toLowerCase(),
        )
        const validCode = state.communities.some(
          (item) =>
            item.active &&
            item.inviteCode.toLowerCase() ===
              input.inviteCode.trim().toLowerCase(),
        )
        if (emailExists || !validCode) return false
        setState((previous) =>
          demoReducer(previous, { type: 'register', ...input }),
        )
        return true
      }

      setServerError('')
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          data: {
            name: input.name.trim(),
            phone: input.phone.trim(),
            city: input.city.trim(),
          },
        },
      })
      if (error) {
        setServerError(error.message)
        return false
      }

      if (data.session && data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            phone: input.phone.trim(),
            city: input.city.trim(),
          })
          .eq('id', data.user.id)
        if (profileError) {
          setServerError(profileError.message)
          return false
        }
        const { error: membershipError } = await supabase.rpc(
          'request_community_membership',
          { p_invitation_code: input.inviteCode.trim() },
        )
        if (membershipError) {
          setServerError(membershipError.message)
          return false
        }
        await refreshServerState(data.user)
      }
      return true
    },
    recover: async (email) => {
      if (!isSupabaseConfigured || !supabase) return true
      setServerError('')
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: `${window.location.origin}/recover` },
      )
      if (error) {
        setServerError(error.message)
        return false
      }
      return true
    },
    logout: async () => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signOut()
        if (error) setServerError(error.message)
      }
      setSessionUser(null)
      setState(isSupabaseConfigured ? emptyServerState() : loadDemoState())
    },
    reset: () => {
      if (!isSupabaseConfigured)
        setState((previous) => demoReducer(previous, { type: 'reset' }))
    },
    switchUser: (userId) => {
      if (!isSupabaseConfigured)
        setState((previous) =>
          demoReducer(previous, { type: 'switch-user', userId }),
        )
    },
    canManage: (communityId) =>
      Boolean(user && canManageCommunity(state, user.id, communityId)),
    isMember: (communityId) =>
      Boolean(user && isApprovedMember(state, user.id, communityId)),
  }

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>
}
