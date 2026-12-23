import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import './index.css'
import './app.css'
import { EmptyState } from '@/components/ui/PageBits'
import { isSupabaseConfigured } from '@/lib/supabase'
import { router } from './app/router'
import { AppProvider } from './app/AppProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>
    ) : (
      <main dir="rtl">
        <EmptyState
          title="האפליקציה עדיין לא מחוברת לשרת"
          description="יש להגדיר את VITE_SUPABASE_URL ואת VITE_SUPABASE_PUBLISHABLE_KEY בקובץ .env ולהפעיל מחדש. ההוראות נמצאות ב־README."
        />
      </main>
    )}
  </StrictMode>,
)
