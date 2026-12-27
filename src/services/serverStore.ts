import { getSupabase } from '@/lib/supabase'
import { notificationTexts } from './messages'
import type {
  AppAction,
  AppState,
  DeliveryOffer,
  Membership,
  ParcelRequest,
  Ride,
  RideRequest,
} from './types'

const PHOTO_BUCKET = 'parcel-photos'
const DEFAULT_TIME_ZONE = 'Asia/Jerusalem'
const SEAT_HOLD_MS = 15 * 60_000
const PHOTO_URL_SECONDS = 60 * 60

interface ProfileRow {
  id: string
  name: string
  email: string | null
  phone: string | null
  city: string | null
  phone_visible: boolean
  is_platform_admin: boolean
}

interface CommunityRow {
  id: string
  name: string
  city: string
  time_zone: string
  description: string
  invitation_code: string | null
  status: 'active' | 'inactive'
}

interface MembershipRow {
  id: string
  user_id: string
  community_id: string
  status: Membership['status']
  role: Membership['role']
  requested_at: string
}

interface RideRow {
  id: string
  community_id: string
  driver_id: string
  origin: string
  destination: string
  origin_area: string
  destination_area: string
  ride_date: string
  ride_time: string
  seats_total: number
  seats_available: number
  price: number | null
  ride_type: Ride['rideType']
  description: string
  approval_required: boolean
  status: 'active' | 'full' | 'cancelled' | 'completed'
}

interface RideRequestRow {
  id: string
  ride_id: string
  passenger_id: string
  seats: number
  status: RideRequest['status']
  created_at: string
}

interface ParcelRow {
  id: string
  community_id: string
  requester_id: string
  origin: string
  destination: string
  pickup_address: string
  delivery_address: string
  pickup_date: string
  delivery_date: string
  description: string
  photo_path: string | null
  price: number | null
  status: ParcelRequest['status']
}

interface OfferRow {
  id: string
  parcel_id: string
  offering_user_id: string
  message: string
  price: number | null
  status: DeliveryOffer['status']
  created_at: string
}

interface NotificationRow {
  id: string
  recipient_id: string
  notification_type: string
  title: string
  content: string
  href: string
  read_at: string | null
  created_at: string
}

async function rows<T>(
  query: PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as T[]
}

async function run(query: PromiseLike<{ error: unknown }>) {
  const { error } = await query
  if (error) throw error
}

const rpc = (name: string, args: Record<string, unknown>) =>
  run(getSupabase().rpc(name, args))

export const emptyState: AppState = {
  currentUserId: '',
  activeCommunityId: '',
  users: [],
  communities: [],
  memberships: [],
  rides: [],
  rideRequests: [],
  parcels: [],
  deliveryOffers: [],
  notifications: [],
}

const photoUrls = new Map<string, { url: string; expires: number }>()

async function signPhotos(paths: string[]) {
  const missing = paths.filter(
    (path) => (photoUrls.get(path)?.expires ?? 0) < Date.now(),
  )
  if (!missing.length) return
  const { data } = await getSupabase()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrls(missing, PHOTO_URL_SECONDS)
  // Renew a little early. A photo that cannot be signed is simply not shown.
  const expires = Date.now() + (PHOTO_URL_SECONDS - 600) * 1000
  data?.forEach((item) => {
    if (item.path && item.signedUrl)
      photoUrls.set(item.path, { url: item.signedUrl, expires })
  })
}

/** Loads everything the row-level security policies let this user see. */
export async function loadAppState(userId: string): Promise<AppState> {
  const db = getSupabase()
  const recent = { ascending: false }
  const [
    profiles,
    communities,
    memberships,
    rides,
    rideRequests,
    seatOffers,
    parcels,
    offers,
    notifications,
  ] = await Promise.all([
    rows<ProfileRow>(db.rpc('list_visible_profiles')),
    rows<CommunityRow>(db.rpc('list_visible_communities')),
    rows<MembershipRow>(db.from('community_memberships').select('*')),
    rows<RideRow>(
      db.from('rides').select('*').order('created_at', recent).limit(1000),
    ),
    rows<RideRequestRow>(
      db
        .from('ride_join_requests')
        .select('*')
        .order('created_at', recent)
        .limit(1000),
    ),
    rows<{ request_id: string; notified_at: string }>(
      db
        .from('ride_waitlist')
        .select('request_id, notified_at')
        .eq('status', 'notified'),
    ),
    rows<ParcelRow>(
      db
        .from('parcel_requests')
        .select('*')
        .order('created_at', recent)
        .limit(1000),
    ),
    rows<OfferRow>(
      db
        .from('delivery_offers')
        .select('*')
        .order('created_at', recent)
        .limit(1000),
    ),
    rows<NotificationRow>(
      db
        .from('notifications')
        .select('*')
        .order('created_at', recent)
        .limit(100),
    ),
  ])
  if (!profiles.some((row) => row.id === userId))
    throw new Error('Profile not found')
  await signPhotos(
    parcels.flatMap((parcel) => (parcel.photo_path ? [parcel.photo_path] : [])),
  )

  const communityAdmins = new Set(
    memberships
      .filter((item) => item.status === 'approved' && item.role === 'admin')
      .map((item) => item.user_id),
  )
  const offeredRequests = new Set(
    seatOffers
      .filter(
        (item) => Date.parse(item.notified_at) + SEAT_HOLD_MS > Date.now(),
      )
      .map((item) => item.request_id),
  )

  return {
    currentUserId: userId,
    activeCommunityId: '',
    users: profiles.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email ?? '',
      phone: row.phone ?? '',
      city: row.city ?? '',
      role: row.is_platform_admin
        ? 'platform_admin'
        : communityAdmins.has(row.id)
          ? 'community_admin'
          : 'user',
      phoneVisible: row.phone_visible,
    })),
    communities: communities.map((row) => ({
      id: row.id,
      name: row.name,
      city: row.city,
      description: row.description,
      inviteCode: row.invitation_code ?? '',
      timeZone: row.time_zone,
      active: row.status === 'active',
    })),
    memberships: memberships.map((row) => ({
      id: row.id,
      userId: row.user_id,
      communityId: row.community_id,
      status: row.status,
      role: row.role,
      requestedAt: row.requested_at,
    })),
    rides: rides.map((row) => ({
      id: row.id,
      communityId: row.community_id,
      ownerId: row.driver_id,
      origin: row.origin,
      destination: row.destination,
      originArea: row.origin_area,
      destinationArea: row.destination_area,
      date: row.ride_date,
      time: row.ride_time.slice(0, 5),
      seatsTotal: row.seats_total,
      seatsAvailable: row.seats_available,
      price: row.price,
      rideType: row.ride_type,
      description: row.description,
      approvalRequired: row.approval_required,
      // A full ride is still open: passengers can join its waiting list.
      status: row.status === 'full' ? 'active' : row.status,
    })),
    rideRequests: rideRequests.map((row) => ({
      id: row.id,
      rideId: row.ride_id,
      userId: row.passenger_id,
      seats: row.seats,
      status: row.status,
      seatOffered: offeredRequests.has(row.id),
      createdAt: row.created_at,
    })),
    parcels: parcels.map((row) => ({
      id: row.id,
      communityId: row.community_id,
      requesterId: row.requester_id,
      origin: row.origin,
      destination: row.destination,
      pickupAddress: row.pickup_address,
      deliveryAddress: row.delivery_address,
      pickupDate: row.pickup_date,
      deliveryDate: row.delivery_date,
      description: row.description,
      imageUrl: photoUrls.get(row.photo_path ?? '')?.url ?? '',
      price: row.price,
      status: row.status,
    })),
    deliveryOffers: offers.map((row) => ({
      id: row.id,
      parcelId: row.parcel_id,
      providerId: row.offering_user_id,
      message: row.message,
      price: row.price,
      status: row.status,
      createdAt: row.created_at,
    })),
    notifications: notifications.map((row) => {
      const [title, message] = notificationTexts[row.notification_type] ?? [
        row.title,
        row.content,
      ]
      return {
        id: row.id,
        userId: row.recipient_id,
        title,
        message,
        href: row.href,
        createdAt: row.created_at,
        read: row.read_at !== null,
      }
    }),
  }
}

const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

async function createParcel(
  userId: string,
  { parcel, photo }: Extract<AppAction, { type: 'create-parcel' }>,
) {
  const bucket = getSupabase().storage.from(PHOTO_BUCKET)
  let photoPath: string | null = null
  if (photo) {
    photoPath = `${parcel.communityId}/${userId}/${crypto.randomUUID()}.${photoExtensions[photo.type]}`
    await run(bucket.upload(photoPath, photo, { contentType: photo.type }))
  }
  try {
    await rpc('create_parcel_request', {
      p_community_id: parcel.communityId,
      p_origin: parcel.origin,
      p_destination: parcel.destination,
      p_pickup_address: parcel.pickupAddress,
      p_delivery_address: parcel.deliveryAddress,
      p_pickup_date: parcel.pickupDate,
      p_delivery_date: parcel.deliveryDate,
      p_description: parcel.description,
      p_photo_path: photoPath,
      p_price: parcel.price,
    })
  } catch (error) {
    if (photoPath) await bucket.remove([photoPath])
    throw error
  }
}

/** Performs one change. The database validates it and checks permissions. */
export async function runAction(
  action: Exclude<AppAction, { type: 'set-community' }>,
  state: AppState,
): Promise<void> {
  const db = getSupabase()
  const userId = state.currentUserId
  switch (action.type) {
    case 'update-profile':
      return run(
        db
          .from('profiles')
          .update({
            name: action.name,
            phone: action.phone,
            city: action.city,
            phone_visible: action.phoneVisible,
          })
          .eq('id', userId),
      )
    case 'join-community':
      return rpc('request_community_membership', {
        p_invitation_code: action.inviteCode,
      })
    case 'membership-decision':
      return rpc('decide_community_membership', {
        p_membership_id: action.membershipId,
        p_approved: action.approved,
      })
    case 'remove-member':
      return rpc('remove_community_member', {
        p_membership_id: action.membershipId,
      })
    case 'create-community':
      return rpc('create_community', {
        p_name: action.name,
        p_city: action.city,
        p_time_zone: DEFAULT_TIME_ZONE,
        p_description: action.description,
        p_invitation_code: action.inviteCode,
      })
    case 'update-community':
      return rpc('update_community_as_platform_admin', {
        p_community_id: action.communityId,
        p_name: action.name,
        p_city: action.city,
        p_time_zone:
          state.communities.find((item) => item.id === action.communityId)
            ?.timeZone ?? DEFAULT_TIME_ZONE,
        p_description: action.description,
        p_invitation_code: action.inviteCode,
        p_status: action.active ? 'active' : 'inactive',
      })
    case 'edit-community-details': {
      const community = state.communities.find(
        (item) => item.id === action.communityId,
      )
      const role = state.users.find((item) => item.id === userId)?.role
      // Platform administrators may not be members of the community.
      if (community && role === 'platform_admin')
        return runAction(
          {
            type: 'update-community',
            communityId: community.id,
            name: action.name,
            city: community.city,
            description: action.description,
            inviteCode: community.inviteCode,
            active: community.active,
          },
          state,
        )
      return rpc('update_managed_community_details', {
        p_community_id: action.communityId,
        p_name: action.name,
        p_description: action.description,
      })
    }
    case 'assign-admin':
      return rpc('assign_community_admin', {
        p_user_id: action.userId,
        p_community_id: action.communityId,
      })
    case 'create-ride':
      return rpc('create_ride', {
        p_community_id: action.ride.communityId,
        p_origin: action.ride.origin,
        p_destination: action.ride.destination,
        p_origin_area: action.ride.originArea,
        p_destination_area: action.ride.destinationArea,
        p_ride_date: action.ride.date,
        p_ride_time: action.ride.time,
        p_seats_total: action.ride.seatsTotal,
        p_price: action.ride.price,
        p_ride_type: action.ride.rideType,
        p_description: action.ride.description,
        p_approval_required: action.ride.approvalRequired,
      })
    case 'request-ride':
      return rpc('request_ride', { p_ride_id: action.rideId, p_seats: 1 })
    case 'ride-decision':
      return rpc('decide_ride_request', {
        p_request_id: action.requestId,
        p_approved: action.approved,
      })
    case 'cancel-ride-request':
      return rpc('cancel_ride_request', { p_request_id: action.requestId })
    case 'confirm-waiting':
      return rpc('confirm_waitlist_seat', { p_request_id: action.requestId })
    case 'cancel-ride':
      return rpc('cancel_ride', { p_ride_id: action.rideId })
    case 'complete-ride':
      return rpc('complete_ride', { p_ride_id: action.rideId })
    case 'create-parcel':
      return createParcel(userId, action)
    case 'cancel-parcel':
      return rpc('cancel_parcel_request', { p_parcel_id: action.parcelId })
    case 'make-offer':
      return rpc('make_delivery_offer', {
        p_parcel_id: action.parcelId,
        p_message: action.message,
        p_price: action.price,
      })
    case 'cancel-offer':
      return rpc('cancel_delivery_offer', { p_offer_id: action.offerId })
    case 'offer-decision':
      return rpc('decide_delivery_offer', {
        p_offer_id: action.offerId,
        p_accepted: action.accepted,
      })
    case 'delivery-status':
      return rpc('update_parcel_delivery_status', {
        p_parcel_id: action.parcelId,
        p_status: action.status,
      })
    case 'mark-notification':
      return run(
        db
          .from('notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('id', action.notificationId)
          .is('read_at', null),
      )
    case 'mark-all-notifications':
      return run(
        db
          .from('notifications')
          .update({ read_at: new Date().toISOString() })
          .eq('recipient_id', userId)
          .is('read_at', null),
      )
  }
}
