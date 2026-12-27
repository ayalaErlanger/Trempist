import { createBrowserRouter, Navigate } from 'react-router-dom'
import { App } from './App'
import { RequireAuth } from './RequireAuth'
import {
  LoginPage,
  RecoverPage,
  RegisterPage,
  ResetPasswordPage,
} from '@/pages/AuthPages'
import {
  DashboardPage,
  MyRidesPage,
  PublishRidePage,
  RideDetailsPage,
  RideSearchPage,
} from '@/pages/RidePages'
import {
  DeliveryOffersPage,
  MyParcelsPage,
  ParcelDetailsPage,
  ParcelSearchPage,
  PublishParcelPage,
} from '@/pages/ParcelPages'
import {
  CommunityAdminPage,
  CommunityDetailsPage,
  CommunitiesPage,
  PlatformAdminPage,
} from '@/pages/CommunityPages'
import { NotificationsPage, ProfilePage } from '@/pages/AccountPages'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/recover', element: <RecoverPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <RequireAuth />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'rides', element: <RideSearchPage /> },
          { path: 'rides/new', element: <PublishRidePage /> },
          { path: 'rides/:id', element: <RideDetailsPage /> },
          { path: 'my-rides', element: <MyRidesPage /> },
          { path: 'parcels', element: <ParcelSearchPage /> },
          { path: 'parcels/new', element: <PublishParcelPage /> },
          { path: 'parcels/:id', element: <ParcelDetailsPage /> },
          { path: 'my-parcels', element: <MyParcelsPage /> },
          { path: 'delivery-offers', element: <DeliveryOffersPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'communities', element: <CommunitiesPage /> },
          { path: 'communities/:id', element: <CommunityDetailsPage /> },
          { path: 'admin/community', element: <CommunityAdminPage /> },
          { path: 'admin/platform', element: <PlatformAdminPage /> },
          { path: '*', element: <Navigate to="/dashboard" replace /> },
        ],
      },
    ],
  },
])
