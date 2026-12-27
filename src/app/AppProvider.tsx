import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { getSupabase } from '@/lib/supabase'
import { redeemRegistrationInvite, signOut } from '@/services/auth'
import { describeError } from '@/services/messages'
import { emptyState, loadAppState, runAction } from '@/services/serverStore'
import type { AppAction, AppState } from '@/services/types'
import { AppContext, type AppContextValue } from './context'

const COMMUNITY_KEY = 'trampist-active-community'
const REFRESH_MS = 60_000

export function AppProvider({ children }: { children: ReactNode }) {
  // undefined: session not known yet. null: signed out.
  const [userId, setUserId] = useState<string | null | undefined>(undefined)
  const [data, setData] = useState<AppState>(emptyState)
  const [loadError, setLoadError] = useState('')
  const [toast, setToast] = useState('')
  const [chosenCommunity, setChosenCommunity] = useState(
    () => window.localStorage.getItem(COMMUNITY_KEY) ?? '',
  )
  const latestLoad = useRef(0)
  const inFlight = useRef(new Set<string>())

  useEffect(() => {
    // Only store the id here: calling Supabase inside this callback deadlocks.
    const { data: listener } = getSupabase().auth.onAuthStateChange(
      (_event, session) => setUserId(session?.user.id ?? null),
    )
    return () => listener.subscription.unsubscribe()
  }, [])

  const refresh = useCallback(async (id: string) => {
    const load = ++latestLoad.current
    try {
      const next = await loadAppState(id)
      if (load !== latestLoad.current) return
      setData(next)
      setLoadError('')
    } catch (error) {
      if (load === latestLoad.current) setLoadError(describeError(error))
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    const loads = latestLoad
    const start = async () => {
      try {
        await redeemRegistrationInvite()
      } catch (error) {
        setToast(describeError(error))
      }
      await refresh(userId)
    }
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void refresh(userId)
    }
    void start()
    const timer = window.setInterval(refreshIfVisible, REFRESH_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      // Discard a response that arrives after the user changed.
      loads.current++
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [userId, refresh])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 8000)
    return () => window.clearTimeout(timer)
  }, [toast])

  // Never show one user's data to the next user signing in on this device.
  const loaded = Boolean(userId) && data.currentUserId === userId
  const state = useMemo<AppState>(() => {
    if (!loaded) return emptyState
    const available = data.memberships
      .filter(
        (item) =>
          item.userId === data.currentUserId &&
          item.status === 'approved' &&
          data.communities.some(
            (community) =>
              community.id === item.communityId && community.active,
          ),
      )
      .map((item) => item.communityId)
    return {
      ...data,
      activeCommunityId: available.includes(chosenCommunity)
        ? chosenCommunity
        : (available[0] ?? ''),
    }
  }, [loaded, data, chosenCommunity])

  const user = state.users.find((item) => item.id === state.currentUserId)

  async function dispatch(action: AppAction): Promise<boolean> {
    if (action.type === 'set-community') {
      setChosenCommunity(action.communityId)
      window.localStorage.setItem(COMMUNITY_KEY, action.communityId)
      return true
    }
    if (!userId) return false
    // A second click while the first is still being saved does nothing.
    const key = JSON.stringify(action)
    if (inFlight.current.has(key)) return false
    inFlight.current.add(key)
    try {
      await runAction(action, state)
      setToast('')
      await refresh(userId)
      return true
    } catch (error) {
      setToast(describeError(error))
      void refresh(userId)
      return false
    } finally {
      inFlight.current.delete(key)
    }
  }

  const approvedIn = (communityId: string, adminOnly: boolean) =>
    state.communities.some((item) => item.id === communityId && item.active) &&
    state.memberships.some(
      (item) =>
        item.userId === state.currentUserId &&
        item.communityId === communityId &&
        item.status === 'approved' &&
        (!adminOnly || item.role === 'admin'),
    )

  const value: AppContextValue = {
    state,
    user,
    activeCommunity: state.communities.find(
      (item) => item.id === state.activeCommunityId,
    ),
    loading: userId === undefined || (Boolean(userId) && !loaded),
    loadError: userId && !loaded ? loadError : '',
    dispatch,
    retry: () => {
      setLoadError('')
      if (userId) void refresh(userId)
    },
    logout: async () => {
      try {
        await signOut()
      } catch (error) {
        setToast(describeError(error))
      }
    },
    canManage: (communityId) =>
      user?.role === 'platform_admin' || approvedIn(communityId, true),
    isMember: (communityId) => approvedIn(communityId, false),
  }

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div className="app-toast" role="alert" dir="rtl">
          <span>{toast}</span>
          <button
            type="button"
            aria-label="סגירת ההודעה"
            onClick={() => setToast('')}
          >
            ×
          </button>
        </div>
      )}
    </AppContext.Provider>
  )
}
