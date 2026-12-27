import { supabase } from '@/lib/supabase'
import type {
  DemoAction,
  DemoState,
  DemoUser,
  DeliveryOffer,
  DemoNotification,
  ParcelRequest,
  Ride,
  RideRequest,
  Membership,
  Community,
} from './demoStore'

type Row = Record<string, unknown>

function requireClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function text(row: Row, key: string) {
  return typeof row[key] === 'string' ? row[key] : ''
}

function numberValue(row: Row, key: string) {
  const value = row[key]
  return typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Number(value)
      : 0
}

function nullableNumber(row: Row, key: string) {
  const value = row[key]
  if (value === null || value === undefined) return null
  return typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Number(value)
      : null
}

function booleanValue(row: Row, key: string) {
  return row[key] === true
}

async function fetchRows(table: string, columns = '*') {
  const client = requireClient()
  const { data, error } = await client.from(table).select(columns)
  if (error) throw error
  return (data ?? []) as unknown as Row[]
}

async function rpc(name: string, args: Record<string, unknown>) {
  const client = requireClient()
  const { error } = await client.rpc(name, args)
  if (error) throw error
}

function mapCommunity(row: Row): Community {
  return {
    id: text(row, 'id'),
    name: text(row, 'name'),
    city: text(row, 'city'),
    description: text(row, 'description'),
    inviteCode: text(row, 'invitation_code'),
    active: text(row, 'status') === 'active',
  }
}

function mapMembership(row: Row): Membership {
  return {
    id: text(row, 'id'),
    userId: text(row, 'user_id'),
    communityId: text(row, 'community_id'),
    status: text(row, 'status') as Membership['status'],
    role: text(row, 'role') as Membership['role'],
    requestedAt: text(row, 'requested_at'),
  }
}

function mapRide(row: Row): Ride {
  const status = text(row, 'status')
  return {
    id: text(row, 'id'),
    communityId: text(row, 'community_id'),
    ownerId: text(row, 'driver_id'),
    origin: text(row, 'origin'),
    destination: text(row, 'destination'),
    originArea: text(row, 'origin_area'),
    destinationArea: text(row, 'destination_area'),
    date: text(row, 'ride_date'),
    time: text(row, 'ride_time'),
    seatsTotal: numberValue(row, 'seats_total'),
    seatsAvailable: numberValue(row, 'seats_available'),
    price: nullableNumber(row, 'price'),
    rideType: text(row, 'ride_type') as Ride['rideType'],
    description: text(row, 'description'),
    approvalRequired: booleanValue(row, 'approval_required'),
    status:
      status === 'cancelled' || status === 'completed' ? 'cancelled' : 'active',
  }
}

function mapRideRequest(row: Row): RideRequest {
  return {
    id: text(row, 'id'),
    rideId: text(row, 'ride_id'),
    userId: text(row, 'passenger_id'),
    seats: numberValue(row, 'seats'),
    status: text(row, 'status') as RideRequest['status'],
    createdAt: text(row, 'created_at'),
  }
}

function mapParcel(row: Row): ParcelRequest {
  return {
    id: text(row, 'id'),
    communityId: text(row, 'community_id'),
    requesterId: text(row, 'requester_id'),
    origin: text(row, 'origin'),
    destination: text(row, 'destination'),
    pickupAddress: text(row, 'pickup_address'),
    deliveryAddress: text(row, 'delivery_address'),
    pickupDate: text(row, 'pickup_date'),
    deliveryDate: text(row, 'delivery_date'),
    description: text(row, 'description'),
    imageData: '',
    price: nullableNumber(row, 'price'),
    status: text(row, 'status') as ParcelRequest['status'],
  }
}

function mapOffer(row: Row): DeliveryOffer {
  return {
    id: text(row, 'id'),
    parcelId: text(row, 'parcel_id'),
    providerId: text(row, 'offering_user_id'),
    message: text(row, 'message'),
    price: nullableNumber(row, 'price'),
    status: text(row, 'status') as DeliveryOffer['status'],
    createdAt: text(row, 'created_at'),
  }
}

function mapNotification(row: Row): DemoNotification {
  return {
    id: text(row, 'id'),
    userId: text(row, 'recipient_id'),
    title: text(row, 'title'),
    message: text(row, 'content'),
    href: text(row, 'href'),
    createdAt: text(row, 'created_at'),
    read: row.read_at !== null && row.read_at !== undefined,
  }
}

async function loadRelatedProfiles(
  memberships: Membership[],
  rides: Ride[],
  rideRequests: RideRequest[],
  parcels: ParcelRequest[],
  offers: DeliveryOffer[],
) {
  const pairs = new Map<string, { profileId: string; communityId: string }>()
  const add = (profileId: string, communityId: string) => {
    if (profileId && communityId)
      pairs.set(`${profileId}:${communityId}`, {
        profileId,
        communityId,
      })
  }

  memberships.forEach((item) => add(item.userId, item.communityId))
  rides.forEach((item) => add(item.ownerId, item.communityId))
  rideRequests.forEach((item) => {
    const ride = rides.find((candidate) => candidate.id === item.rideId)
    if (ride) add(item.userId, ride.communityId)
  })
  parcels.forEach((item) => add(item.requesterId, item.communityId))
  offers.forEach((item) => {
    const parcel = parcels.find((candidate) => candidate.id === item.parcelId)
    if (parcel) add(item.providerId, parcel.communityId)
  })

  const client = requireClient()
  const profiles = await Promise.all(
    [...pairs.values()].map(async ({ profileId, communityId }) => {
      const { data, error } = await client.rpc('get_community_profile', {
        p_profile_id: profileId,
        p_community_id: communityId,
      })
      if (error) throw error
      return (data ?? []) as Row[]
    }),
  )
  return profiles.flat()
}

export async function loadSupabaseState(
  userId: string,
  email: string,
  name: string,
) {
  const client = requireClient()
  const [
    profileResult,
    platformAdminResult,
    communities,
    membershipsRows,
    ridesRows,
    rideRequestsRows,
    parcelsRows,
    offersRows,
    notificationsRows,
  ] = await Promise.all([
    client.from('profiles').select('*').eq('id', userId).maybeSingle(),
    client.rpc('is_platform_admin'),
    fetchRows('communities', 'id,name,city,time_zone,description,status'),
    fetchRows('community_memberships'),
    fetchRows('rides'),
    fetchRows('ride_join_requests'),
    fetchRows('parcel_requests'),
    fetchRows('delivery_offers'),
    fetchRows('notifications'),
  ])

  if (profileResult.error) throw profileResult.error
  if (platformAdminResult.error) throw platformAdminResult.error

  const memberships = membershipsRows.map(mapMembership)
  const rides = ridesRows.map(mapRide)
  const rideRequests = rideRequestsRows.map(mapRideRequest)
  const parcels = parcelsRows.map(mapParcel)
  const offers = offersRows.map(mapOffer)
  const relatedProfiles = await loadRelatedProfiles(
    memberships,
    rides,
    rideRequests,
    parcels,
    offers,
  )

  const profile = (profileResult.data ?? {}) as Row
  const currentRole = platformAdminResult.data
    ? 'platform_admin'
    : memberships.some(
          (item) =>
            item.userId === userId &&
            item.status === 'approved' &&
            item.role === 'admin',
        )
      ? 'community_admin'
      : 'user'
  const currentUser: DemoUser = {
    id: userId,
    name: text(profile, 'name') || name || email.split('@')[0],
    email: text(profile, 'email') || email,
    phone: text(profile, 'phone'),
    city: text(profile, 'city'),
    role: currentRole,
    password: '',
    phoneVisible: booleanValue(profile, 'phone_visible'),
  }

  const users = new Map<string, DemoUser>([[userId, currentUser]])
  relatedProfiles.forEach((row) => {
    const id = text(row, 'id')
    if (!id || users.has(id)) return
    const admin = memberships.some(
      (item) =>
        item.userId === id &&
        item.status === 'approved' &&
        item.role === 'admin',
    )
    users.set(id, {
      id,
      name: text(row, 'name'),
      email: text(row, 'email'),
      phone: text(row, 'phone'),
      city: text(row, 'city'),
      role: admin ? 'community_admin' : 'user',
      password: '',
      phoneVisible: Boolean(text(row, 'phone')),
    })
  })

  const activeCommunityId =
    memberships.find(
      (item) =>
        item.userId === userId &&
        item.status === 'approved' &&
        communities.some(
          (community) =>
            text(community, 'id') === item.communityId &&
            text(community, 'status') === 'active',
        ),
    )?.communityId ?? ''

  return {
    currentUserId: userId,
    activeCommunityId,
    users: [...users.values()],
    communities: communities.map(mapCommunity),
    memberships,
    rides,
    rideRequests,
    parcels,
    deliveryOffers: offers,
    notifications: notificationsRows.map(mapNotification),
  } satisfies DemoState
}

export async function executeSupabaseAction(
  action: DemoAction,
  userId: string,
) {
  const client = requireClient()
  switch (action.type) {
    case 'switch-user':
    case 'logout':
    case 'reset':
    case 'set-community':
    case 'register':
      return
    case 'update-profile': {
      const { error } = await client
        .from('profiles')
        .update({
          name: action.name,
          phone: action.phone,
          city: action.city,
          phone_visible: action.phoneVisible,
        })
        .eq('id', userId)
      if (error) throw error
      return
    }
    case 'join-community':
      await rpc('request_community_membership', {
        p_invitation_code: action.inviteCode,
      })
      return
    case 'membership-decision':
      await rpc('decide_community_membership', {
        p_membership_id: action.membershipId,
        p_approved: action.approved,
      })
      return
    case 'remove-member':
      await rpc('remove_community_member', {
        p_membership_id: action.membershipId,
      })
      return
    case 'create-community':
      await rpc('create_community', {
        p_name: action.name,
        p_city: action.city,
        p_time_zone: 'Asia/Jerusalem',
        p_description: action.description,
        p_invitation_code: action.inviteCode,
      })
      return
    case 'update-community':
      await rpc('update_community_as_platform_admin', {
        p_community_id: action.communityId,
        p_name: action.name,
        p_city: action.city,
        p_time_zone: 'Asia/Jerusalem',
        p_description: action.description,
        p_invitation_code: action.inviteCode,
        p_status: action.active ? 'active' : 'inactive',
      })
      return
    case 'edit-community-details':
      await rpc('update_managed_community_details', {
        p_community_id: action.communityId,
        p_name: action.name,
        p_description: action.description,
      })
      return
    case 'assign-admin':
      await rpc('assign_community_admin', {
        p_user_id: action.userId,
        p_community_id: action.communityId,
      })
      return
    case 'create-ride':
      await rpc('create_ride', {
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
      return
    case 'request-ride':
      await rpc('request_ride', { p_ride_id: action.rideId })
      return
    case 'ride-decision':
      await rpc('decide_ride_request', {
        p_request_id: action.requestId,
        p_approved: action.approved,
      })
      return
    case 'cancel-ride-request':
      await rpc('cancel_ride_request', { p_request_id: action.requestId })
      return
    case 'confirm-waiting':
      await rpc('confirm_waitlist_seat', { p_request_id: action.requestId })
      return
    case 'cancel-ride':
      await rpc('cancel_ride', { p_ride_id: action.rideId })
      return
    case 'create-parcel':
      await rpc('create_parcel_request', {
        p_community_id: action.parcel.communityId,
        p_origin: action.parcel.origin,
        p_destination: action.parcel.destination,
        p_pickup_address: action.parcel.pickupAddress,
        p_delivery_address: action.parcel.deliveryAddress,
        p_pickup_date: action.parcel.pickupDate,
        p_delivery_date: action.parcel.deliveryDate,
        p_description: action.parcel.description,
        p_photo_path: null,
        p_price: action.parcel.price,
      })
      return
    case 'make-offer':
      await rpc('make_delivery_offer', {
        p_parcel_id: action.parcelId,
        p_message: action.message,
        p_price: action.price,
      })
      return
    case 'cancel-offer':
      await rpc('cancel_delivery_offer', { p_offer_id: action.offerId })
      return
    case 'offer-decision':
      await rpc('decide_delivery_offer', {
        p_offer_id: action.offerId,
        p_accepted: action.accepted,
      })
      return
    case 'delivery-status':
      await rpc('update_parcel_delivery_status', {
        p_parcel_id: action.parcelId,
        p_status: action.status,
      })
      return
    case 'mark-notification': {
      const { error } = await client
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', action.notificationId)
        .eq('recipient_id', userId)
      if (error) throw error
      return
    }
    case 'mark-all-notifications': {
      const { error } = await client
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('recipient_id', userId)
        .is('read_at', null)
      if (error) throw error
    }
  }
}
