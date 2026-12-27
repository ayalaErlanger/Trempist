import { Navigate, Outlet } from 'react-router-dom'
import { useDemo } from './context'

export function RequireAuth() {
  const { user, authLoading } = useDemo()
  if (authLoading) return null
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
