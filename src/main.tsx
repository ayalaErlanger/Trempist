import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import './index.css'
import './app.css'
import './lib/supabase'
import { router } from './app/router'
import { DemoProvider } from './app/DemoContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoProvider>
      <RouterProvider router={router} />
    </DemoProvider>
  </StrictMode>,
)
