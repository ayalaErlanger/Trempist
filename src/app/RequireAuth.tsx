import { Navigate, Outlet } from 'react-router-dom'
import { EmptyState, PrimaryButton } from '@/components/ui/PageBits'
import { useApp } from './context'

export function RequireAuth() {
  const { user, loading, loadError, retry } = useApp()
  if (user) return <Outlet />
  if (loadError)
    return (
      <EmptyState
        title="לא הצלחנו לטעון את הנתונים"
        description={loadError}
        action={<PrimaryButton onClick={retry}>ניסיון נוסף</PrimaryButton>}
      />
    )
  if (loading)
    return (
      <p className="muted-copy" role="status">
        טוענים את הנתונים…
      </p>
    )
  return <Navigate to="/login" replace />
}
