export type UserRole = 'user' | 'community_admin' | 'platform_admin'
export type MembershipStatus = 'pending' | 'approved' | 'rejected'
export type RideType = 'passengers' | 'parcels' | 'both'
export type RideRequestStatus =
  'pending' | 'approved' | 'rejected' | 'waiting' | 'joined' | 'cancelled'
export type ParcelStatus =
  | 'published'
  | 'offer_received'
  | 'offer_accepted'
  | 'collected'
  | 'delivered'
  | 'cancelled'
export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled'

export interface AppUser {
  id: string
  name: string
  email: string
  phone: string
  city: string
  role: UserRole
  phoneVisible: boolean
}

export interface Community {
  id: string
  name: string
  city: string
  description: string
  /** Empty unless the current user administers the community. */
  inviteCode: string
  timeZone: string
  active: boolean
}

export interface Membership {
  id: string
  userId: string
  communityId: string
  status: MembershipStatus
  role: 'member' | 'admin'
  requestedAt: string
}

export interface Ride {
  id: string
  communityId: string
  ownerId: string
  origin: string
  destination: string
  originArea: string
  destinationArea: string
  date: string
  time: string
  seatsTotal: number
  seatsAvailable: number
  price: number | null
  rideType: RideType
  description: string
  approvalRequired: boolean
  status: 'active' | 'cancelled' | 'completed'
}

export interface RideRequest {
  id: string
  rideId: string
  userId: string
  seats: number
  status: RideRequestStatus
  /** A freed seat is being held for this waiting passenger. */
  seatOffered: boolean
  createdAt: string
}

export interface ParcelRequest {
  id: string
  communityId: string
  requesterId: string
  origin: string
  destination: string
  pickupAddress: string
  deliveryAddress: string
  pickupDate: string
  deliveryDate: string
  description: string
  /** Short-lived signed URL, or empty when there is no photo. */
  imageUrl: string
  price: number | null
  status: ParcelStatus
}

export interface DeliveryOffer {
  id: string
  parcelId: string
  providerId: string
  message: string
  price: number | null
  status: OfferStatus
  createdAt: string
}

export interface AppNotification {
  id: string
  userId: string
  title: string
  message: string
  href: string
  createdAt: string
  read: boolean
}

export interface AppState {
  currentUserId: string
  activeCommunityId: string
  users: AppUser[]
  communities: Community[]
  memberships: Membership[]
  rides: Ride[]
  rideRequests: RideRequest[]
  parcels: ParcelRequest[]
  deliveryOffers: DeliveryOffer[]
  notifications: AppNotification[]
}

export type AppAction =
  | { type: 'set-community'; communityId: string }
  | {
      type: 'update-profile'
      name: string
      phone: string
      city: string
      phoneVisible: boolean
    }
  | { type: 'join-community'; inviteCode: string }
  | { type: 'membership-decision'; membershipId: string; approved: boolean }
  | { type: 'remove-member'; membershipId: string }
  | {
      type: 'create-community'
      name: string
      city: string
      description: string
      inviteCode: string
    }
  | {
      type: 'update-community'
      communityId: string
      name: string
      city: string
      description: string
      inviteCode: string
      active: boolean
    }
  | {
      type: 'edit-community-details'
      communityId: string
      name: string
      description: string
    }
  | { type: 'assign-admin'; userId: string; communityId: string }
  | {
      type: 'create-ride'
      ride: Omit<Ride, 'id' | 'ownerId' | 'seatsAvailable' | 'status'>
    }
  | { type: 'request-ride'; rideId: string }
  | { type: 'ride-decision'; requestId: string; approved: boolean }
  | { type: 'cancel-ride-request'; requestId: string }
  | { type: 'confirm-waiting'; requestId: string }
  | { type: 'cancel-ride'; rideId: string }
  | { type: 'complete-ride'; rideId: string }
  | {
      type: 'create-parcel'
      parcel: Omit<ParcelRequest, 'id' | 'requesterId' | 'status' | 'imageUrl'>
      photo: File | null
    }
  | {
      type: 'make-offer'
      parcelId: string
      message: string
      price: number | null
    }
  | { type: 'cancel-parcel'; parcelId: string }
  | { type: 'cancel-offer'; offerId: string }
  | { type: 'offer-decision'; offerId: string; accepted: boolean }
  | {
      type: 'delivery-status'
      parcelId: string
      status: 'collected' | 'delivered'
    }
  | { type: 'mark-notification'; notificationId: string }
  | { type: 'mark-all-notifications' }
