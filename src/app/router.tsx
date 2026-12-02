import { createBrowserRouter } from 'react-router-dom'
import { App } from './App'
import { PlaceholderPage } from '@/pages/PlaceholderPage'

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      { index: true, element: <PlaceholderPage route="/" /> },
      { path: 'login', element: <PlaceholderPage route="/login" /> },
      { path: 'register', element: <PlaceholderPage route="/register" /> },
      { path: 'dashboard', element: <PlaceholderPage route="/dashboard" /> },
      { path: 'rides', element: <PlaceholderPage route="/rides" /> },
      { path: 'rides/new', element: <PlaceholderPage route="/rides/new" /> },
      { path: 'rides/:id', element: <PlaceholderPage route="/rides/:id" /> },
      { path: 'my-rides', element: <PlaceholderPage route="/my-rides" /> },
      { path: 'parcels', element: <PlaceholderPage route="/parcels" /> },
      { path: 'profile', element: <PlaceholderPage route="/profile" /> },
      { path: 'community', element: <PlaceholderPage route="/community" /> },
    ],
  },
])
