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

export interface DemoUser {
  id: string
  name: string
  email: string
  phone: string
  city: string
  role: UserRole
  password: string
  phoneVisible: boolean
}

export interface Community {
  id: string
  name: string
  city: string
  description: string
  inviteCode: string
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
  status: 'active' | 'cancelled'
}

export interface RideRequest {
  id: string
  rideId: string
  userId: string
  seats: number
  status: RideRequestStatus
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
  imageData: string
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

export interface DemoNotification {
  id: string
  userId: string
  title: string
  message: string
  href: string
  createdAt: string
  read: boolean
}

export interface DemoState {
  currentUserId: string
  activeCommunityId: string
  users: DemoUser[]
  communities: Community[]
  memberships: Membership[]
  rides: Ride[]
  rideRequests: RideRequest[]
  parcels: ParcelRequest[]
  deliveryOffers: DeliveryOffer[]
  notifications: DemoNotification[]
}

const STORAGE_KEY = 'trampist-demo-v1'
const isoDay = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}
const isoNow = () => new Date().toISOString()
const localDay = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

export function createInitialState(): DemoState {
  return {
    currentUserId: 'user-ayala',
    activeCommunityId: 'community-center',
    users: [
      {
        id: 'user-ayala',
        name: 'איילה ארלנגר',
        email: 'ayala@trampist.demo',
        phone: '050-123-4567',
        city: 'תל אביב',
        role: 'user',
        password: 'demo123',
        phoneVisible: true,
      },
      {
        id: 'user-daniel',
        name: 'דניאל כהן',
        email: 'daniel@trampist.demo',
        phone: '052-222-1111',
        city: 'ירושלים',
        role: 'user',
        password: 'demo123',
        phoneVisible: true,
      },
      {
        id: 'user-noa',
        name: 'נועה לוי',
        email: 'noa@trampist.demo',
        phone: '054-555-2040',
        city: 'תל אביב',
        role: 'community_admin',
        password: 'demo123',
        phoneVisible: false,
      },
      {
        id: 'user-avi',
        name: 'אבי ישראלי',
        email: 'admin@trampist.demo',
        phone: '050-900-1000',
        city: 'חיפה',
        role: 'platform_admin',
        password: 'demo123',
        phoneVisible: false,
      },
      {
        id: 'user-tamar',
        name: 'תמר בן דוד',
        email: 'tamar@trampist.demo',
        phone: '052-780-2345',
        city: 'חיפה',
        role: 'user',
        password: 'demo123',
        phoneVisible: true,
      },
      {
        id: 'user-tal',
        name: 'טל מזרחי',
        email: 'tal@trampist.demo',
        phone: '054-330-4411',
        city: 'ירושלים',
        role: 'user',
        password: 'demo123',
        phoneVisible: true,
      },
    ],
    communities: [
      {
        id: 'community-center',
        name: 'קהילת מרכז העיר',
        city: 'תל אביב',
        description: 'נוסעים יחד בין תל אביב, גוש דן והסביבה.',
        inviteCode: 'CENTER24',
        active: true,
      },
      {
        id: 'community-jerusalem',
        name: 'ירושלים והסביבה',
        city: 'ירושלים',
        description: 'הדרך שלנו לחבר בין שכונות העיר והיישובים מסביבה.',
        inviteCode: 'JLM2026',
        active: true,
      },
      {
        id: 'community-north',
        name: 'קהילת הצפון',
        city: 'חיפה',
        description: 'שיתוף נסיעות ומשלוחים באזור הצפון.',
        inviteCode: 'NORTH88',
        active: true,
      },
    ],
    memberships: [
      {
        id: 'm1',
        userId: 'user-ayala',
        communityId: 'community-center',
        status: 'approved',
        role: 'member',
        requestedAt: isoNow(),
      },
      {
        id: 'm2',
        userId: 'user-ayala',
        communityId: 'community-jerusalem',
        status: 'approved',
        role: 'member',
        requestedAt: isoNow(),
      },
      {
        id: 'm3',
        userId: 'user-daniel',
        communityId: 'community-center',
        status: 'approved',
        role: 'member',
        requestedAt: isoNow(),
      },
      {
        id: 'm4',
        userId: 'user-daniel',
        communityId: 'community-jerusalem',
        status: 'approved',
        role: 'member',
        requestedAt: isoNow(),
      },
      {
        id: 'm5',
        userId: 'user-noa',
        communityId: 'community-center',
        status: 'approved',
        role: 'admin',
        requestedAt: isoNow(),
      },
      {
        id: 'm6',
        userId: 'user-tamar',
        communityId: 'community-north',
        status: 'approved',
        role: 'member',
        requestedAt: isoNow(),
      },
      {
        id: 'm7',
        userId: 'user-avi',
        communityId: 'community-center',
        status: 'approved',
        role: 'admin',
        requestedAt: isoNow(),
      },
      {
        id: 'm8',
        userId: 'user-tal',
        communityId: 'community-center',
        status: 'pending',
        role: 'member',
        requestedAt: isoNow(),
      },
    ],
    rides: [
      {
        id: 'ride-1',
        communityId: 'community-center',
        ownerId: 'user-daniel',
        origin: 'תל אביב',
        destination: 'ירושלים',
        originArea: 'תחנת סבידור',
        destinationArea: 'התחנה המרכזית',
        date: isoDay(1),
        time: '08:15',
        seatsTotal: 3,
        seatsAvailable: 2,
        price: null,
        rideType: 'both',
        description: 'יוצאים בזמן, אפשר לעצור לקפה בדרך.',
        approvalRequired: true,
        status: 'active',
      },
      {
        id: 'ride-2',
        communityId: 'community-center',
        ownerId: 'user-ayala',
        origin: 'תל אביב',
        destination: 'חיפה',
        originArea: 'כיכר רבין',
        destinationArea: 'מרכז הכרמל',
        date: isoDay(2),
        time: '17:30',
        seatsTotal: 2,
        seatsAvailable: 2,
        price: 35,
        rideType: 'passengers',
        description: 'נסיעה נוחה צפונה, מקום לשתי נוסעות.',
        approvalRequired: false,
        status: 'active',
      },
      {
        id: 'ride-3',
        communityId: 'community-jerusalem',
        ownerId: 'user-noa',
        origin: 'ירושלים',
        destination: 'תל אביב',
        originArea: 'גבעת שאול',
        destinationArea: 'עזריאלי',
        date: isoDay(3),
        time: '07:45',
        seatsTotal: 3,
        seatsAvailable: 1,
        price: 25,
        rideType: 'passengers',
        description: 'יוצאים אחרי הקפה של הבוקר.',
        approvalRequired: true,
        status: 'active',
      },
      {
        id: 'ride-4',
        communityId: 'community-north',
        ownerId: 'user-tamar',
        origin: 'חיפה',
        destination: 'עכו',
        originArea: 'מרכז הכרמל',
        destinationArea: 'העיר העתיקה',
        date: isoDay(4),
        time: '10:00',
        seatsTotal: 3,
        seatsAvailable: 3,
        price: null,
        rideType: 'both',
        description: 'נסיעה קצרה, אפשר להצטרף בדרך.',
        approvalRequired: false,
        status: 'active',
      },
    ],
    rideRequests: [
      {
        id: 'rr-1',
        rideId: 'ride-1',
        userId: 'user-noa',
        seats: 1,
        status: 'approved',
        createdAt: isoNow(),
      },
      {
        id: 'rr-2',
        rideId: 'ride-2',
        userId: 'user-daniel',
        seats: 1,
        status: 'pending',
        createdAt: isoNow(),
      },
    ],
    parcels: [
      {
        id: 'parcel-1',
        communityId: 'community-center',
        requesterId: 'user-ayala',
        origin: 'תל אביב',
        destination: 'ירושלים',
        pickupAddress: 'שדרות רוטשילד 32',
        deliveryAddress: 'רחביה, ירושלים',
        pickupDate: isoDay(1),
        deliveryDate: isoDay(2),
        description: 'ספרים וחפצים אישיים, ארוזים בקרטון קטן.',
        imageData: '',
        price: 30,
        status: 'offer_received',
      },
      {
        id: 'parcel-2',
        communityId: 'community-jerusalem',
        requesterId: 'user-daniel',
        origin: 'ירושלים',
        destination: 'תל אביב',
        pickupAddress: 'קטמון',
        deliveryAddress: 'פלורנטין',
        pickupDate: isoDay(2),
        deliveryDate: isoDay(2),
        description: 'מעטפה עם מסמכים, איסוף בשעות אחר הצהריים.',
        imageData: '',
        price: null,
        status: 'published',
      },
      {
        id: 'parcel-3',
        communityId: 'community-north',
        requesterId: 'user-tamar',
        origin: 'חיפה',
        destination: 'קריית מוצקין',
        pickupAddress: 'מרכז הכרמל',
        deliveryAddress: 'משכנות האמנים',
        pickupDate: isoDay(3),
        deliveryDate: isoDay(3),
        description: 'חבילה קטנה, גמישים בשעת האיסוף.',
        imageData: '',
        price: 20,
        status: 'published',
      },
    ],
    deliveryOffers: [
      {
        id: 'offer-1',
        parcelId: 'parcel-1',
        providerId: 'user-daniel',
        message: 'אני יוצא לירושלים מחר בבוקר.',
        price: 25,
        status: 'pending',
        createdAt: isoNow(),
      },
    ],
    notifications: [
      {
        id: 'n1',
        userId: 'user-ayala',
        title: 'הצעת משלוח חדשה',
        message: 'דניאל הציע להעביר את החבילה שלך לירושלים.',
        href: '/parcels/parcel-1',
        createdAt: isoNow(),
        read: false,
      },
      {
        id: 'n2',
        userId: 'user-ayala',
        title: 'ברוכה הבאה לדרך',
        message: 'הפרופיל שלך מוכן, אפשר להתחיל לחפש נסיעות.',
        href: '/dashboard',
        createdAt: isoNow(),
        read: true,
      },
      {
        id: 'n3',
        userId: 'user-noa',
        title: 'בקשת הצטרפות לקהילה',
        message: 'טל מזרחי ממתין לאישור בקהילת מרכז העיר.',
        href: '/admin/community',
        createdAt: isoNow(),
        read: false,
      },
    ],
  }
}

export function loadDemoState(): DemoState {
  if (typeof window === 'undefined') return createInitialState()
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    return saved ? (JSON.parse(saved) as DemoState) : createInitialState()
  } catch {
    return createInitialState()
  }
}

let saveFailureReported = false

export function saveDemoState(state: DemoState) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    saveFailureReported = false
  } catch {
    // Storage can be full (usually from parcel photos) or blocked.
    if (saveFailureReported) return
    saveFailureReported = true
    window.alert(
      'לא ניתן לשמור את השינויים בדפדפן, ייתכן שהאחסון מלא. השינויים האחרונים יאבדו ברענון הדף. אפשר לנסות תמונה קטנה יותר או לאפס את נתוני ההדגמה.',
    )
  }
}

export function isApprovedMember(
  state: DemoState,
  userId: string,
  communityId: string,
) {
  return (
    state.memberships.some(
      (membership) =>
        membership.userId === userId &&
        membership.communityId === communityId &&
        membership.status === 'approved',
    ) &&
    state.communities.some(
      (community) => community.id === communityId && community.active,
    )
  )
}

export function canManageCommunity(
  state: DemoState,
  userId: string,
  communityId: string,
) {
  const user = state.users.find((item) => item.id === userId)
  return (
    user?.role === 'platform_admin' ||
    (state.communities.some(
      (community) => community.id === communityId && community.active,
    ) &&
      state.memberships.some(
        (membership) =>
          membership.userId === userId &&
          membership.communityId === communityId &&
          membership.status === 'approved' &&
          membership.role === 'admin',
      ))
  )
}

function notification(
  userId: string,
  title: string,
  message: string,
  href: string,
): DemoNotification {
  return {
    id: makeId('notice'),
    userId,
    title,
    message,
    href,
    createdAt: isoNow(),
    read: false,
  }
}

function notifyWaitingUser(state: DemoState, ride: Ride) {
  const next = state.rideRequests
    .filter(
      (request) => request.rideId === ride.id && request.status === 'waiting',
    )
    .sort((left, right) => compareRequestOrder(state, left, right))[0]
  if (next) {
    state.notifications.unshift(
      notification(
        next.userId,
        'התפנה מקום בנסיעה',
        `התפנה מקום ל${ride.origin}–${ride.destination}. אפשר לאשר הצטרפות.`,
        `/rides/${ride.id}`,
      ),
    )
  }
}

function compareRequestOrder(
  state: DemoState,
  left: RideRequest,
  right: RideRequest,
) {
  return (
    left.createdAt.localeCompare(right.createdAt) ||
    state.rideRequests.indexOf(right) - state.rideRequests.indexOf(left)
  )
}

function notifyCommunityAdmins(
  state: DemoState,
  community: Community,
  member: DemoUser,
) {
  state.users
    .filter((admin) => canManageCommunity(state, admin.id, community.id))
    .forEach((admin) => {
      state.notifications.unshift(
        notification(
          admin.id,
          'בקשת הצטרפות חדשה',
          `${member.name} ביקש/ה להצטרף ל${community.name}.`,
          '/admin/community',
        ),
      )
    })
}

export type DemoAction =
  | { type: 'switch-user'; userId: string }
  | { type: 'logout' }
  | { type: 'set-community'; communityId: string }
  | { type: 'reset' }
  | {
      type: 'register'
      name: string
      email: string
      phone: string
      city: string
      password: string
      inviteCode: string
    }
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
  | {
      type: 'create-parcel'
      parcel: Omit<ParcelRequest, 'id' | 'requesterId' | 'status'>
    }
  | {
      type: 'make-offer'
      parcelId: string
      message: string
      price: number | null
    }
  | { type: 'cancel-offer'; offerId: string }
  | { type: 'offer-decision'; offerId: string; accepted: boolean }
  | {
      type: 'delivery-status'
      parcelId: string
      status: 'collected' | 'delivered'
    }
  | { type: 'mark-notification'; notificationId: string }
  | { type: 'mark-all-notifications' }

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  const next = structuredClone(state)
  const currentUserId = next.currentUserId

  switch (action.type) {
    case 'switch-user':
      if (next.users.some((user) => user.id === action.userId)) {
        next.currentUserId = action.userId
        next.activeCommunityId =
          next.memberships.find(
            (membership) =>
              membership.userId === action.userId &&
              membership.status === 'approved' &&
              next.communities.some(
                (community) =>
                  community.id === membership.communityId && community.active,
              ),
          )?.communityId ?? ''
      }
      return next
    case 'logout':
      next.currentUserId = ''
      next.activeCommunityId = ''
      return next
    case 'set-community':
      if (isApprovedMember(next, currentUserId, action.communityId))
        next.activeCommunityId = action.communityId
      return next
    case 'reset':
      return createInitialState()
    case 'register': {
      const userId = makeId('user')
      next.users.push({
        id: userId,
        name: action.name,
        email: action.email,
        phone: action.phone,
        city: action.city,
        password: action.password,
        role: 'user',
        phoneVisible: false,
      })
      next.currentUserId = userId
      next.activeCommunityId = ''
      const community = next.communities.find(
        (item) =>
          item.active &&
          item.inviteCode.toLowerCase() ===
            action.inviteCode.trim().toLowerCase(),
      )
      if (community) {
        next.memberships.push({
          id: makeId('membership'),
          userId,
          communityId: community.id,
          status: 'pending',
          role: 'member',
          requestedAt: isoNow(),
        })
        const member = next.users.find((item) => item.id === userId)
        if (member) notifyCommunityAdmins(next, community, member)
      }
      return next
    }
    case 'update-profile': {
      const user = next.users.find((item) => item.id === currentUserId)
      if (user)
        Object.assign(user, {
          name: action.name,
          phone: action.phone,
          city: action.city,
          phoneVisible: action.phoneVisible,
        })
      return next
    }
    case 'join-community': {
      const community = next.communities.find(
        (item) =>
          item.active &&
          item.inviteCode.toLowerCase() ===
            action.inviteCode.trim().toLowerCase(),
      )
      if (
        community &&
        !next.memberships.some(
          (membership) =>
            membership.userId === currentUserId &&
            membership.communityId === community.id &&
            membership.status !== 'rejected',
        )
      ) {
        next.memberships.push({
          id: makeId('membership'),
          userId: currentUserId,
          communityId: community.id,
          status: 'pending',
          role: 'member',
          requestedAt: isoNow(),
        })
        const member = next.users.find((user) => user.id === currentUserId)
        if (member) notifyCommunityAdmins(next, community, member)
      }
      return next
    }
    case 'membership-decision': {
      const membership = next.memberships.find(
        (item) => item.id === action.membershipId,
      )
      if (
        membership &&
        membership.status === 'pending' &&
        canManageCommunity(next, currentUserId, membership.communityId)
      ) {
        membership.status = action.approved ? 'approved' : 'rejected'
        if (action.approved && membership.userId === currentUserId)
          next.activeCommunityId = membership.communityId
        const community = next.communities.find(
          (item) => item.id === membership.communityId,
        )
        next.notifications.unshift(
          notification(
            membership.userId,
            action.approved ? 'הצטרפת לקהילה' : 'בקשת ההצטרפות נדחתה',
            action.approved
              ? `הבקשה שלך ל${community?.name ?? 'קהילה'} אושרה.`
              : `הבקשה שלך ל${community?.name ?? 'קהילה'} נדחתה.`,
            '/communities',
          ),
        )
      }
      return next
    }
    case 'remove-member': {
      const membership = next.memberships.find(
        (item) => item.id === action.membershipId,
      )
      if (
        membership &&
        canManageCommunity(next, currentUserId, membership.communityId) &&
        membership.userId !== currentUserId
      ) {
        membership.status = 'rejected'
      }
      return next
    }
    case 'create-community':
      if (
        next.users.find((user) => user.id === currentUserId)?.role ===
          'platform_admin' &&
        !next.communities.some(
          (community) =>
            community.inviteCode.toLowerCase() ===
            action.inviteCode.trim().toLowerCase(),
        )
      ) {
        next.communities.push({
          id: makeId('community'),
          name: action.name,
          city: action.city,
          description: action.description,
          inviteCode: action.inviteCode,
          active: true,
        })
      }
      return next
    case 'update-community':
      if (
        next.users.find((user) => user.id === currentUserId)?.role ===
        'platform_admin'
      ) {
        const community = next.communities.find(
          (item) => item.id === action.communityId,
        )
        const codeInUse = next.communities.some(
          (item) =>
            item.id !== action.communityId &&
            item.inviteCode.toLowerCase() ===
              action.inviteCode.trim().toLowerCase(),
        )
        if (community && !codeInUse)
          Object.assign(community, {
            name: action.name,
            city: action.city,
            description: action.description,
            inviteCode: action.inviteCode.trim().toUpperCase(),
            active: action.active,
          })
        if (
          community &&
          !community.active &&
          next.activeCommunityId === community.id
        ) {
          next.activeCommunityId =
            next.memberships.find(
              (membership) =>
                membership.userId === currentUserId &&
                membership.status === 'approved' &&
                membership.communityId !== community.id &&
                next.communities.some(
                  (candidate) =>
                    candidate.id === membership.communityId && candidate.active,
                ),
            )?.communityId ?? ''
        }
      }
      return next
    case 'edit-community-details': {
      const community = next.communities.find(
        (item) => item.id === action.communityId && item.active,
      )
      if (community && canManageCommunity(next, currentUserId, community.id)) {
        Object.assign(community, {
          name: action.name,
          description: action.description,
        })
      }
      return next
    }
    case 'assign-admin':
      if (
        next.users.find((user) => user.id === currentUserId)?.role ===
        'platform_admin'
      ) {
        const user = next.users.find((item) => item.id === action.userId)
        if (
          user &&
          !next.memberships.some(
            (membership) =>
              membership.userId === user.id &&
              membership.communityId === action.communityId &&
              membership.status === 'approved',
          )
        ) {
          next.memberships
            .filter(
              (membership) =>
                membership.userId === user.id &&
                membership.communityId === action.communityId &&
                membership.status === 'pending',
            )
            .forEach((membership) => {
              membership.status = 'rejected'
            })
          next.memberships.push({
            id: makeId('membership'),
            userId: user.id,
            communityId: action.communityId,
            status: 'approved',
            role: 'admin',
            requestedAt: isoNow(),
          })
        } else {
          const membership = next.memberships.find(
            (item) =>
              item.userId === action.userId &&
              item.communityId === action.communityId &&
              item.status === 'approved',
          )
          if (membership) membership.role = 'admin'
        }
        if (user && user.role !== 'platform_admin')
          user.role = 'community_admin'
      }
      return next
    case 'create-ride':
      if (
        isApprovedMember(next, currentUserId, action.ride.communityId) &&
        action.ride.date >= localDay() &&
        Number.isInteger(action.ride.seatsTotal) &&
        action.ride.seatsTotal >= 1 &&
        action.ride.seatsTotal <= 8 &&
        (action.ride.price === null ||
          (Number.isFinite(action.ride.price) && action.ride.price >= 0))
      ) {
        next.rides.unshift({
          ...action.ride,
          id: makeId('ride'),
          ownerId: currentUserId,
          seatsAvailable: action.ride.seatsTotal,
          status: 'active',
        })
      }
      return next
    case 'request-ride': {
      const ride = next.rides.find(
        (item) => item.id === action.rideId && item.status === 'active',
      )
      const duplicate = next.rideRequests.some(
        (request) =>
          request.rideId === action.rideId &&
          request.userId === currentUserId &&
          ['pending', 'approved', 'joined', 'waiting'].includes(request.status),
      )
      if (
        ride &&
        ride.rideType !== 'parcels' &&
        ride.ownerId !== currentUserId &&
        isApprovedMember(next, currentUserId, ride.communityId) &&
        !duplicate
      ) {
        const full = ride.seatsAvailable < 1
        const request: RideRequest = {
          id: makeId('ride-request'),
          rideId: ride.id,
          userId: currentUserId,
          seats: 1,
          status: full
            ? 'waiting'
            : ride.approvalRequired
              ? 'pending'
              : 'joined',
          createdAt: isoNow(),
        }
        next.rideRequests.unshift(request)
        if (request.status === 'joined') {
          ride.seatsAvailable -= 1
          next.notifications.unshift(
            notification(
              ride.ownerId,
              'נוסע/ת הצטרף/ה לנסיעה',
              `${next.users.find((user) => user.id === currentUserId)?.name} הצטרף/ה לנסיעה ללא צורך באישור.`,
              `/rides/${ride.id}`,
            ),
          )
        } else if (request.status === 'pending')
          next.notifications.unshift(
            notification(
              ride.ownerId,
              'בקשת הצטרפות לנסיעה',
              `${next.users.find((user) => user.id === currentUserId)?.name} רוצה להצטרף לנסיעה שלך.`,
              `/rides/${ride.id}`,
            ),
          )
        else
          next.notifications.unshift(
            notification(
              currentUserId,
              'נוספת לרשימת ההמתנה',
              'נעדכן אותך אם יתפנה מקום בנסיעה.',
              `/rides/${ride.id}`,
            ),
          )
      }
      return next
    }
    case 'ride-decision': {
      const request = next.rideRequests.find(
        (item) => item.id === action.requestId,
      )
      const ride = next.rides.find((item) => item.id === request?.rideId)
      if (
        request &&
        ride?.ownerId === currentUserId &&
        isApprovedMember(next, currentUserId, ride.communityId) &&
        request.status === 'pending'
      ) {
        if (action.approved && ride.seatsAvailable > 0) {
          request.status = 'approved'
          ride.seatsAvailable -= request.seats
        } else if (action.approved) {
          request.status = 'waiting'
        } else request.status = 'rejected'
        next.notifications.unshift(
          notification(
            request.userId,
            request.status === 'approved'
              ? 'בקשת הנסיעה אושרה'
              : request.status === 'waiting'
                ? 'הצטרפת לרשימת ההמתנה'
                : 'בקשת הנסיעה נדחתה',
            request.status === 'approved'
              ? 'המקום שלך בנסיעה נשמר.'
              : request.status === 'waiting'
                ? 'הנסיעה התמלאה, נעדכן כשיתפנה מקום.'
                : 'הנהג/ת לא אישר/ה את הבקשה הפעם.',
            `/rides/${ride.id}`,
          ),
        )
      }
      return next
    }
    case 'cancel-ride-request': {
      const request = next.rideRequests.find(
        (item) => item.id === action.requestId && item.userId === currentUserId,
      )
      const ride = next.rides.find((item) => item.id === request?.rideId)
      if (
        request &&
        ride &&
        isApprovedMember(next, currentUserId, ride.communityId) &&
        ['pending', 'approved', 'joined', 'waiting'].includes(request.status)
      ) {
        const freesSeat = ['approved', 'joined'].includes(request.status)
        const wasWaiting = request.status === 'waiting'
        request.status = 'cancelled'
        if (freesSeat) {
          ride.seatsAvailable = Math.min(
            ride.seatsTotal,
            ride.seatsAvailable + request.seats,
          )
        }
        if (freesSeat || (wasWaiting && ride.seatsAvailable > 0))
          notifyWaitingUser(next, ride)
      }
      return next
    }
    case 'confirm-waiting': {
      const request = next.rideRequests.find(
        (item) =>
          item.id === action.requestId &&
          item.userId === currentUserId &&
          item.status === 'waiting',
      )
      const ride = next.rides.find(
        (item) => item.id === request?.rideId && item.status === 'active',
      )
      if (
        request &&
        ride &&
        isApprovedMember(next, currentUserId, ride.communityId) &&
        ride.seatsAvailable >= request.seats
      ) {
        const earlierWaiting = next.rideRequests.some(
          (item) =>
            item.rideId === ride.id &&
            item.status === 'waiting' &&
            compareRequestOrder(next, item, request) < 0,
        )
        if (!earlierWaiting) {
          request.status = 'joined'
          ride.seatsAvailable -= request.seats
          next.notifications.unshift(
            notification(
              ride.ownerId,
              'נוסע/ת אישר/ה מקום',
              `${next.users.find((user) => user.id === currentUserId)?.name} הצטרף/ה לנסיעה.`,
              `/rides/${ride.id}`,
            ),
          )
        }
      }
      return next
    }
    case 'cancel-ride': {
      const ride = next.rides.find(
        (item) =>
          item.id === action.rideId &&
          item.ownerId === currentUserId &&
          item.status === 'active',
      )
      if (ride && isApprovedMember(next, currentUserId, ride.communityId)) {
        ride.status = 'cancelled'
        next.rideRequests
          .filter(
            (request) =>
              request.rideId === ride.id &&
              ['pending', 'approved', 'joined', 'waiting'].includes(
                request.status,
              ),
          )
          .forEach((request) => {
            request.status = 'cancelled'
            next.notifications.unshift(
              notification(
                request.userId,
                'הנסיעה בוטלה',
                `הנסיעה ${ride.origin}–${ride.destination} בוטלה על ידי הנהג/ת.`,
                '/my-rides',
              ),
            )
          })
      }
      return next
    }
    case 'create-parcel':
      if (
        isApprovedMember(next, currentUserId, action.parcel.communityId) &&
        action.parcel.pickupDate >= localDay() &&
        action.parcel.deliveryDate >= action.parcel.pickupDate &&
        (action.parcel.price === null ||
          (Number.isFinite(action.parcel.price) && action.parcel.price >= 0))
      ) {
        next.parcels.unshift({
          ...action.parcel,
          id: makeId('parcel'),
          requesterId: currentUserId,
          status: 'published',
        })
      }
      return next
    case 'make-offer': {
      const parcel = next.parcels.find(
        (item) =>
          item.id === action.parcelId &&
          ['published', 'offer_received'].includes(item.status),
      )
      const duplicate = next.deliveryOffers.some(
        (offer) =>
          offer.parcelId === action.parcelId &&
          offer.providerId === currentUserId &&
          ['pending', 'accepted'].includes(offer.status),
      )
      if (
        parcel &&
        parcel.requesterId !== currentUserId &&
        isApprovedMember(next, currentUserId, parcel.communityId) &&
        !duplicate
      ) {
        next.deliveryOffers.unshift({
          id: makeId('offer'),
          parcelId: parcel.id,
          providerId: currentUserId,
          message: action.message,
          price: action.price,
          status: 'pending',
          createdAt: isoNow(),
        })
        parcel.status = 'offer_received'
        next.notifications.unshift(
          notification(
            parcel.requesterId,
            'הצעת משלוח חדשה',
            `${next.users.find((user) => user.id === currentUserId)?.name} הציע/ה להעביר את החבילה.`,
            `/parcels/${parcel.id}`,
          ),
        )
      }
      return next
    }
    case 'cancel-offer': {
      const offer = next.deliveryOffers.find(
        (item) =>
          item.id === action.offerId &&
          item.providerId === currentUserId &&
          item.status === 'pending',
      )
      const parcel = next.parcels.find((item) => item.id === offer?.parcelId)
      if (
        offer &&
        parcel &&
        isApprovedMember(next, currentUserId, parcel.communityId)
      ) {
        offer.status = 'cancelled'
        if (
          parcel.status === 'offer_received' &&
          !next.deliveryOffers.some(
            (item) => item.parcelId === parcel.id && item.status === 'pending',
          )
        ) {
          parcel.status = 'published'
        }
        next.notifications.unshift(
          notification(
            parcel.requesterId,
            'הצעת הובלה בוטלה',
            'אחד השליחים ביטל את ההצעה שלו.',
            `/parcels/${parcel.id}`,
          ),
        )
      }
      return next
    }
    case 'offer-decision': {
      const offer = next.deliveryOffers.find(
        (item) => item.id === action.offerId,
      )
      const parcel = next.parcels.find((item) => item.id === offer?.parcelId)
      if (
        offer &&
        parcel?.requesterId === currentUserId &&
        isApprovedMember(next, currentUserId, parcel.communityId) &&
        offer.status === 'pending'
      ) {
        if (action.accepted) {
          offer.status = 'accepted'
          parcel.status = 'offer_accepted'
          next.deliveryOffers
            .filter(
              (item) =>
                item.parcelId === parcel.id &&
                item.id !== offer.id &&
                item.status === 'pending',
            )
            .forEach((other) => {
              other.status = 'rejected'
              next.notifications.unshift(
                notification(
                  other.providerId,
                  'ההצעה נסגרה',
                  'הבקשה קיבלה הצעה אחרת.',
                  `/parcels/${parcel.id}`,
                ),
              )
            })
          next.notifications.unshift(
            notification(
              offer.providerId,
              'הצעת המשלוח התקבלה',
              'אפשר לתאם איסוף ולסמן כשהחבילה נאספה.',
              `/parcels/${parcel.id}`,
            ),
          )
        } else {
          offer.status = 'rejected'
          parcel.status = next.deliveryOffers.some(
            (item) => item.parcelId === parcel.id && item.status === 'pending',
          )
            ? 'offer_received'
            : 'published'
          next.notifications.unshift(
            notification(
              offer.providerId,
              'הצעת המשלוח נדחתה',
              'המבקשים בחרו שלא להתקדם עם ההצעה הפעם.',
              `/parcels/${parcel.id}`,
            ),
          )
        }
      }
      return next
    }
    case 'delivery-status': {
      const parcel = next.parcels.find(
        (item) =>
          item.id === action.parcelId &&
          item.status ===
            (action.status === 'collected' ? 'offer_accepted' : 'collected'),
      )
      const offer = next.deliveryOffers.find(
        (item) =>
          item.parcelId === action.parcelId && item.status === 'accepted',
      )
      if (
        parcel &&
        offer?.providerId === currentUserId &&
        isApprovedMember(next, currentUserId, parcel.communityId)
      ) {
        parcel.status = action.status
        next.notifications.unshift(
          notification(
            parcel.requesterId,
            action.status === 'collected' ? 'החבילה נאספה' : 'החבילה נמסרה',
            action.status === 'collected'
              ? 'השליח/ה עדכן/ה שהחבילה נאספה.'
              : 'המשלוח הושלם בהצלחה.',
            `/parcels/${parcel.id}`,
          ),
        )
      }
      return next
    }
    case 'mark-notification': {
      const item = next.notifications.find(
        (notice) =>
          notice.id === action.notificationId &&
          notice.userId === currentUserId,
      )
      if (item) item.read = true
      return next
    }
    case 'mark-all-notifications':
      next.notifications
        .filter((notice) => notice.userId === currentUserId)
        .forEach((notice) => {
          notice.read = true
        })
      return next
  }
}

export const demoAccounts = [
  { label: 'איילה · משתמשת', email: 'ayala@trampist.demo' },
  { label: 'נועה · מנהלת קהילה', email: 'noa@trampist.demo' },
  { label: 'אבי · מנהל מערכת', email: 'admin@trampist.demo' },
  { label: 'דניאל · משתמש', email: 'daniel@trampist.demo' },
  { label: 'תמר · קהילת הצפון', email: 'tamar@trampist.demo' },
  { label: 'טל · בקשת חברות', email: 'tal@trampist.demo' },
]
