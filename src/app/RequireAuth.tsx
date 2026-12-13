import { Navigate, Outlet } from 'react-router-dom'
import { useDemo } from './context'

export function RequireAuth() {
  const { user } = useDemo()
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
