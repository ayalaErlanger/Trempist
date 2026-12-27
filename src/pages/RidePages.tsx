import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '@/app/context'
import type {
  Ride,
  RideRequest,
  RideRequestStatus,
  RideType,
} from '@/services/types'
import {
  EmptyState,
  Feedback,
  FormField,
  PageHeading,
  Panel,
  PrimaryButton,
  StatusPill,
} from '@/components/ui/PageBits'
import { formatDate, formatMoney } from '@/lib/format'
import { hasDeparted, localDateValue } from '@/lib/validation'

export function DashboardPage() {
  const { state, user, activeCommunity } = useApp()
  if (!user)
    return (
      <EmptyState
        title="צריך להתחבר כדי להמשיך"
        description="כניסה לחשבון תציג את הנסיעות והפעילות שלך."
        action={
          <Link className="action-button action-primary" to="/login">
            כניסה
          </Link>
        }
      />
    )
  const communityIds = state.memberships
    .filter(
      (item) =>
        item.userId === user.id &&
        item.status === 'approved' &&
        state.communities.some(
          (community) => community.id === item.communityId && community.active,
        ),
    )
    .map((item) => item.communityId)
  const rides = state.rides.filter(
    (ride) =>
      ride.status === 'active' &&
      activeCommunity?.active &&
      ride.communityId === activeCommunity.id &&
      ride.date >= localDateValue(),
  )
  const requests = state.rideRequests.filter(
    (request) =>
      request.userId === user.id &&
      ['pending', 'waiting'].includes(request.status),
  )
  const parcels = state.parcels.filter(
    (parcel) =>
      communityIds.includes(parcel.communityId) &&
      ['offer_accepted', 'collected'].includes(parcel.status) &&
      (parcel.requesterId === user.id ||
        state.deliveryOffers.some(
          (offer) =>
            offer.parcelId === parcel.id &&
            offer.providerId === user.id &&
            offer.status === 'accepted',
        )),
  )
  const notices = state.notifications
    .filter((notice) => notice.userId === user.id)
    .slice(0, 3)
  const pendingAsDriver = state.rideRequests.filter(
    (request) =>
      request.status === 'pending' &&
      rides.some(
        (ride) => ride.id === request.rideId && ride.ownerId === user.id,
      ),
  )

  return (
    <div className="page-content">
      <PageHeading
        eyebrow={`${activeCommunity?.city ?? ''} · ${activeCommunity?.name ?? 'קהילה'}`}
        title={`בוקר טוב, ${user.name.split(' ')[0]}`}
        description="הדרך שלך מתחילה כאן. לאן נוסעים היום?"
        action={
          <span className="date-stamp">
            {new Intl.DateTimeFormat('he-IL', {
              day: 'numeric',
              month: 'long',
            }).format(new Date())}
          </span>
        }
      />
      <section className="quick-actions" aria-label="פעולות מהירות">
        <Link className="quick-action quick-action-yellow" to="/rides">
          <span className="quick-icon">↔</span>
          <strong>מציאת נסיעה</strong>
          <small>לאן הדרך לוקחת?</small>
          <b aria-hidden="true">↙</b>
        </Link>
        <Link className="quick-action" to="/rides/new">
          <span className="quick-icon">＋</span>
          <strong>פרסום נסיעה</strong>
          <small>יש מקום פנוי בדרך?</small>
          <b aria-hidden="true">↙</b>
        </Link>
        <Link className="quick-action" to="/parcels/new">
          <span className="quick-icon">□</span>
          <strong>שליחת חבילה</strong>
          <small>מישהו כבר נוסע לשם.</small>
          <b aria-hidden="true">↙</b>
        </Link>
        <Link className="quick-action" to="/parcels">
          <span className="quick-icon">⇢</span>
          <strong>הובלת חבילה</strong>
          <small>לעזור למישהו בדרך.</small>
          <b aria-hidden="true">↙</b>
        </Link>
      </section>

      <div className="dashboard-grid">
        <Panel
          title="נסיעות קרובות"
          action={
            <Link className="text-action" to="/rides">
              כל הנסיעות ←
            </Link>
          }
        >
          {rides.length ? (
            <div className="compact-list">
              {rides.slice(0, 3).map((ride) => (
                <RideRow key={ride.id} ride={ride} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon="↔"
              title="אין נסיעות קרובות"
              description="פרסמי נסיעה או חפשי מסלול שמתאים לך."
              action={
                <Link className="text-action" to="/rides/new">
                  פרסום נסיעה ←
                </Link>
              }
            />
          )}
        </Panel>
        <Panel title="מה מחכה לך?" className="activity-panel">
          <div className="stat-stack">
            <Link to="/my-rides" className="stat-row">
              <span className="stat-icon stat-yellow">↔</span>
              <span>
                <strong>{requests.length + pendingAsDriver.length}</strong>
                <small>בקשות נסיעה פתוחות</small>
              </span>
              <b>←</b>
            </Link>
            <Link to="/my-parcels" className="stat-row">
              <span className="stat-icon">□</span>
              <span>
                <strong>{parcels.length}</strong>
                <small>משלוחים פעילים</small>
              </span>
              <b>←</b>
            </Link>
            <Link to="/communities" className="stat-row">
              <span className="stat-icon">◎</span>
              <span>
                <strong>{communityIds.length}</strong>
                <small>קהילות פעילות</small>
              </span>
              <b>←</b>
            </Link>
          </div>
        </Panel>
        <Panel
          title="עדכונים אחרונים"
          className="notice-panel"
          action={
            <Link className="text-action" to="/notifications">
              כל ההתראות ←
            </Link>
          }
        >
          {notices.length ? (
            <div className="notice-list">
              {notices.map((notice) => (
                <Link
                  className={`notice-row ${notice.read ? '' : 'notice-unread'}`}
                  to={notice.href}
                  key={notice.id}
                >
                  <span className="notice-dot" />
                  <span>
                    <strong>{notice.title}</strong>
                    <small>{notice.message}</small>
                  </span>
                  <time>
                    {new Intl.DateTimeFormat('he-IL', {
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(notice.createdAt))}
                  </time>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon="◉"
              title="אין עדכונים כרגע"
              description="נעדכן אותך כשמשהו יזוז בדרך."
            />
          )}
        </Panel>
        <section className="community-banner">
          <div>
            <span className="page-eyebrow">הקהילה בתנועה</span>
            <h2>
              יותר מקום בדרך.
              <br />
              יותר חיבורים בקהילה.
            </h2>
            <p>
              אתם כבר{' '}
              {
                state.rides.filter(
                  (ride) =>
                    communityIds.includes(ride.communityId) &&
                    ride.status === 'active',
                ).length
              }{' '}
              נסיעות בדרך.
            </p>
          </div>
          <div className="banner-route" aria-hidden="true">
            <i />
            <span />
            <i />
          </div>
          <Link to="/communities" aria-label="לצפייה בקהילות">
            ↙
          </Link>
        </section>
      </div>
    </div>
  )
}

export function RideSearchPage() {
  const { state, activeCommunity, user, isMember } = useApp()
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [originArea, setOriginArea] = useState('')
  const [destinationArea, setDestinationArea] = useState('')
  const [date, setDate] = useState('')
  const [passengers, setPassengers] = useState('1')
  const [sort, setSort] = useState('time')
  const [searched, setSearched] = useState(false)
  const rides = state.rides
    .filter((ride) => {
      if (
        ride.status !== 'active' ||
        !activeCommunity?.active ||
        ride.communityId !== activeCommunity.id
      )
        return false
      if (ride.date < localDateValue()) return false
      if (
        origin &&
        !`${ride.origin} ${ride.originArea}`.includes(origin.trim())
      )
        return false
      if (
        destination &&
        !`${ride.destination} ${ride.destinationArea}`.includes(
          destination.trim(),
        )
      )
        return false
      if (originArea && !ride.originArea.includes(originArea.trim()))
        return false
      if (
        destinationArea &&
        !ride.destinationArea.includes(destinationArea.trim())
      )
        return false
      if (date && ride.date !== date) return false
      if (ride.seatsAvailable < Number(passengers)) return false
      return true
    })
    .sort((a, b) =>
      sort === 'price'
        ? (a.price ?? 0) - (b.price ?? 0)
        : `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`),
    )
  const hasApprovedMembership = Boolean(
    user && activeCommunity && isMember(activeCommunity.id),
  )

  return (
    <div className="page-content">
      <PageHeading
        eyebrow="מקום פנוי בדרך"
        title="לאן נוסעים?"
        description={`נסיעות של ${activeCommunity?.name ?? 'הקהילה שלך'}, מסוננות לפי החברות שלך.`}
        action={
          <Link className="action-button action-primary" to="/rides/new">
            ＋ פרסום נסיעה
          </Link>
        }
      />
      <Panel className="search-panel">
        <form
          className="search-form"
          onSubmit={(event) => {
            event.preventDefault()
            setSearched(true)
          }}
        >
          <FormField label="מאיפה יוצאים?">
            <input
              className="text-input"
              list="city-list"
              placeholder="עיר או אזור"
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
            />
          </FormField>
          <span className="search-arrow" aria-hidden="true">
            ←
          </span>
          <FormField label="לאן מגיעים?">
            <input
              className="text-input"
              list="city-list"
              placeholder="עיר או אזור"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
          </FormField>
          <FormField label="שכונת איסוף (רשות)">
            <input
              className="text-input"
              placeholder="לדוגמה, מרכז העיר"
              value={originArea}
              onChange={(event) => setOriginArea(event.target.value)}
            />
          </FormField>
          <FormField label="שכונת יעד (רשות)">
            <input
              className="text-input"
              placeholder="לדוגמה, התחנה המרכזית"
              value={destinationArea}
              onChange={(event) => setDestinationArea(event.target.value)}
            />
          </FormField>
          <datalist id="city-list">
            {['תל אביב', 'ירושלים', 'חיפה', 'עכו', 'באר שבע', 'נתניה'].map(
              (city) => (
                <option key={city} value={city} />
              ),
            )}
          </datalist>
          <FormField label="תאריך">
            <input
              className="text-input"
              type="date"
              min={localDateValue()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </FormField>
          <FormField label="נוסעים">
            <select
              className="text-input"
              value={passengers}
              onChange={(event) => setPassengers(event.target.value)}
            >
              {Array.from({ length: 8 }, (_, index) => index + 1).map(
                (number) => (
                  <option key={number} value={number}>
                    {number} נוסע{number > 1 ? 'ים' : '/ת'}
                  </option>
                ),
              )}
            </select>
          </FormField>
          <PrimaryButton type="submit">
            חיפוש נסיעה <span aria-hidden="true">⌕</span>
          </PrimaryButton>
          <button
            className="clear-button"
            type="button"
            onClick={() => {
              setOrigin('')
              setDestination('')
              setOriginArea('')
              setDestinationArea('')
              setDate('')
              setPassengers('1')
              setSearched(false)
            }}
          >
            ניקוי סינון
          </button>
        </form>
      </Panel>
      <div className="results-heading">
        <div>
          <span className="page-eyebrow">
            {searched ? 'תוצאות חיפוש' : 'אולי זה המסלול שלך'}
          </span>
          <h2>{rides.length} נסיעות זמינות</h2>
        </div>
        <label className="sort-control">
          מיון לפי{' '}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="time">מועד יציאה</option>
            <option value="price">מחיר</option>
          </select>
        </label>
      </div>
      {!hasApprovedMembership ? (
        <Panel>
          <EmptyState
            title="הקהילה עדיין לא אישרה את החברות שלך"
            description="נתוני נסיעות זמינים רק לחברות מאושרות. אפשר לעקוב אחר סטטוס הבקשה בעמוד הקהילות."
            action={
              <Link className="text-action" to="/communities">
                לעמוד הקהילות ←
              </Link>
            }
          />
        </Panel>
      ) : rides.length ? (
        <div className="ride-grid">
          {rides.map((ride) => (
            <RideCard key={ride.id} ride={ride} />
          ))}
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="⌕"
            title="לא מצאנו נסיעה שמתאימה לחיפוש"
            description="נסי לשנות את המסלול או את התאריך, או פרסמי נסיעה משלך."
            action={
              <Link className="action-button action-secondary" to="/rides/new">
                פרסום נסיעה
              </Link>
            }
          />
        </Panel>
      )}
    </div>
  )
}

export function PublishRidePage() {
  const { activeCommunity, user, dispatch } = useApp()
  const today = localDateValue()
  const [origin, setOrigin] = useState(user?.city ?? '')
  const [destination, setDestination] = useState('')
  const [originArea, setOriginArea] = useState('')
  const [destinationArea, setDestinationArea] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [seats, setSeats] = useState('2')
  const [paid, setPaid] = useState(false)
  const [price, setPrice] = useState('')
  const [rideType, setRideType] = useState<RideType>('passengers')
  const [description, setDescription] = useState('')
  const [approvalRequired, setApprovalRequired] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeCommunity || !user)
      return setError('צריך לבחור קהילה מאושרת לפני פרסום נסיעה.')
    if (date < today) return setError('אי אפשר לפרסם נסיעה לתאריך שעבר.')
    if (Number(seats) < 1 || Number(seats) > 8)
      return setError('מספר המושבים צריך להיות בין 1 ל־8.')
    if (paid && (!Number.isFinite(Number(price)) || Number(price) < 0))
      return setError('יש להזין מחיר תקין, ללא סכום שלילי.')
    setError('')
    const created = await dispatch({
      type: 'create-ride',
      ride: {
        communityId: activeCommunity.id,
        origin: origin.trim(),
        destination: destination.trim(),
        originArea: originArea.trim(),
        destinationArea: destinationArea.trim(),
        date,
        time,
        seatsTotal: Number(seats),
        price: paid ? Number(price) : null,
        rideType,
        description: description.trim(),
        approvalRequired,
      },
    })
    if (created) setSuccess(true)
  }

  return (
    <div className="page-content narrow-page">
      <PageHeading
        eyebrow="פותחים מקום בדרך"
        title="פרסום נסיעה"
        description="הפרטים יעזרו לחברות הקהילה למצוא את המסלול המתאים."
      />
      <Panel className="form-panel">
        {success ? (
          <div className="success-state">
            <span className="confirmation-mark">✓</span>
            <h2>הנסיעה פורסמה</h2>
            <p>המסלול זמין עכשיו לחברות הקהילה המאושרות.</p>
            <div className="button-row">
              <Link className="action-button action-primary" to="/my-rides">
                לנסיעות שלי
              </Link>
              <Link className="action-button action-secondary" to="/rides">
                לצפייה בחיפוש
              </Link>
            </div>
          </div>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            {error && <Feedback tone="error">{error}</Feedback>}
            <div className="form-section-title">
              <span>01</span>
              <div>
                <h2>המסלול</h2>
                <p>מאיפה ולאן נוסעים?</p>
              </div>
            </div>
            <div className="form-grid">
              <FormField label="עיר מוצא" required>
                <input
                  className="text-input"
                  required
                  value={origin}
                  onChange={(event) => setOrigin(event.target.value)}
                />
              </FormField>
              <FormField label="עיר יעד" required>
                <input
                  className="text-input"
                  required
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                />
              </FormField>
              <FormField label="נקודת איסוף" hint="אפשר להשאיר ריק">
                <input
                  className="text-input"
                  value={originArea}
                  onChange={(event) => setOriginArea(event.target.value)}
                />
              </FormField>
              <FormField label="נקודת הורדה" hint="אפשר להשאיר ריק">
                <input
                  className="text-input"
                  value={destinationArea}
                  onChange={(event) => setDestinationArea(event.target.value)}
                />
              </FormField>
            </div>
            <div className="form-section-title">
              <span>02</span>
              <div>
                <h2>מתי ומי מצטרף?</h2>
                <p>תאריך, שעה ומספר מקומות פנויים.</p>
              </div>
            </div>
            <div className="form-grid">
              <FormField label="תאריך יציאה" required>
                <input
                  className="text-input"
                  type="date"
                  min={today}
                  required
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </FormField>
              <FormField label="שעת יציאה" required>
                <input
                  className="text-input"
                  type="time"
                  required
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                />
              </FormField>
              <FormField label="מקומות פנויים" required>
                <input
                  className="text-input"
                  type="number"
                  min="1"
                  max="8"
                  required
                  value={seats}
                  onChange={(event) => setSeats(event.target.value)}
                />
              </FormField>
              <FormField label="סוג נסיעה" required>
                <select
                  className="text-input"
                  value={rideType}
                  onChange={(event) =>
                    setRideType(event.target.value as RideType)
                  }
                >
                  <option value="passengers">נוסעים בלבד</option>
                  <option value="parcels">חבילות בלבד</option>
                  <option value="both">נוסעים וחבילות</option>
                </select>
              </FormField>
            </div>
            <fieldset className="choice-fieldset">
              <legend>תשלום</legend>
              <label className="choice-option">
                <input
                  type="radio"
                  checked={!paid}
                  onChange={() => setPaid(false)}
                />{' '}
                נסיעה ללא תשלום
              </label>
              <label className="choice-option">
                <input
                  type="radio"
                  checked={paid}
                  onChange={() => setPaid(true)}
                />{' '}
                נסיעה בתשלום
              </label>
              {paid && (
                <FormField label="מחיר לנוסע/ת (₪)" required>
                  <input
                    className="text-input"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                  />
                </FormField>
              )}
            </fieldset>
            <FormField label="כמה מילים על הדרך">
              <textarea
                className="text-input text-area"
                rows={3}
                maxLength={400}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="פרטים נוספים שיעזרו להצטרף..."
              />
            </FormField>
            <label className="check-option">
              <input
                type="checkbox"
                checked={approvalRequired}
                onChange={(event) => setApprovalRequired(event.target.checked)}
              />
              <span>
                <strong>אישור שלי נדרש להצטרפות</strong>
                <small>אפשר לבדוק כל בקשה לפני שמקום נשמר.</small>
              </span>
            </label>
            <div className="form-footer-note">
              פרסום ב־
              <strong>{activeCommunity?.name ?? 'קהילה לא נבחרה'}</strong>
            </div>
            <PrimaryButton type="submit">
              פרסום הנסיעה <span aria-hidden="true">←</span>
            </PrimaryButton>
          </form>
        )}
      </Panel>
    </div>
  )
}

export function RideDetailsPage() {
  const { id = '' } = useParams()
  const { state, user, dispatch, isMember, canManage } = useApp()
  const ride = state.rides.find((item) => item.id === id)
  if (!ride || !isMember(ride.communityId))
    return (
      <div className="page-content">
        <EmptyState
          title="הנסיעה לא זמינה"
          description="ייתכן שהיא הוסרה או שאינך חברה בקהילה שבה פורסמה."
          action={
            <Link className="action-button action-secondary" to="/rides">
              חזרה לחיפוש
            </Link>
          }
        />
      </div>
    )
  const owner = state.users.find((item) => item.id === ride.ownerId)
  const community = state.communities.find(
    (item) => item.id === ride.communityId,
  )
  const ownRequest = state.rideRequests.find(
    (item) =>
      item.rideId === ride.id &&
      item.userId === user?.id &&
      ['pending', 'approved', 'joined', 'waiting'].includes(item.status),
  )
  const isOwner = ride.ownerId === user?.id
  const canAdminister = isOwner || canManage(ride.communityId)
  const passengerRide = ride.rideType !== 'parcels'
  const requests = state.rideRequests.filter(
    (request) =>
      request.rideId === ride.id &&
      ['pending', 'approved', 'joined', 'waiting'].includes(request.status),
  )
  const typeNames: Record<RideType, string> = {
    passengers: 'נוסעים בלבד',
    parcels: 'חבילות בלבד',
    both: 'נוסעים וחבילות',
  }
  const approvalNames: Record<RideRequestStatus, string> = {
    pending: 'ממתין לאישור',
    approved: 'אושרה',
    rejected: 'נדחתה',
    waiting: 'ברשימת המתנה',
    joined: 'הצטרפת',
    cancelled: 'בוטלה',
  }

  return (
    <div className="page-content narrow-page">
      <Link className="back-link" to="/rides">
        → חזרה לנסיעות
      </Link>
      <PageHeading
        eyebrow={community?.name}
        title={`${ride.origin} ← ${ride.destination}`}
        description={`${formatDate(ride.date)} · ${ride.time}`}
        action={<StatusPill status={ride.status} />}
      />
      <div className="details-layout">
        <Panel className="ride-detail-main">
          <div className="route-visual">
            <div>
              <i className="route-origin-dot" />
              <span>
                <small>יוצאים מ</small>
                <strong>{ride.origin}</strong>
                {ride.originArea && <small>{ride.originArea}</small>}
              </span>
            </div>
            <span className="route-dashed" />
            <div>
              <i className="route-destination-dot" />
              <span>
                <small>מגיעים ל</small>
                <strong>{ride.destination}</strong>
                {ride.destinationArea && <small>{ride.destinationArea}</small>}
              </span>
            </div>
          </div>
          <div className="detail-facts">
            <div>
              <small>תאריך</small>
              <strong>{formatDate(ride.date)}</strong>
            </div>
            <div>
              <small>שעת יציאה</small>
              <strong>{ride.time}</strong>
            </div>
            <div>
              <small>מקומות</small>
              <strong>
                {ride.seatsAvailable} מתוך {ride.seatsTotal}
              </strong>
            </div>
            <div>
              <small>מחיר</small>
              <strong>{formatMoney(ride.price)}</strong>
            </div>
            <div>
              <small>סוג נסיעה</small>
              <strong>{typeNames[ride.rideType]}</strong>
            </div>
            <div>
              <small>אישור נהג/ת</small>
              <strong>{ride.approvalRequired ? 'נדרש' : 'לא נדרש'}</strong>
            </div>
          </div>
          {ride.description && (
            <div className="description-block">
              <h2>על הדרך</h2>
              <p>{ride.description}</p>
            </div>
          )}
          <div className="driver-line">
            <span className="avatar avatar-large">
              {owner?.name.slice(0, 1)}
            </span>
            <span>
              <small>הנהג/ת</small>
              <strong>{owner?.name}</strong>
            </span>
            <span className="member-badge">חבר/ת קהילה</span>
          </div>
        </Panel>
        <Panel title="הצטרפות לנסיעה" className="join-panel">
          <div className="seats-callout">
            <strong>{ride.seatsAvailable}</strong>
            <span>
              מקומות
              <br />
              פנויים
            </span>
          </div>
          <p>
            {ride.seatsAvailable
              ? `נותרו ${ride.seatsAvailable} מקומות לנסיעה הזאת.`
              : 'הנסיעה מלאה. אפשר להצטרף לרשימת ההמתנה.'}
          </p>
          {ownRequest ? (
            <div className="own-request-state">
              <StatusPill status={ownRequest.status} />
              <p>
                {ownRequest.status === 'waiting' && ownRequest.seatOffered
                  ? 'התפנה מקום, אפשר לאשר הצטרפות.'
                  : approvalNames[ownRequest.status]}
              </p>
              {ownRequest.status === 'waiting' && ownRequest.seatOffered && (
                <PrimaryButton
                  onClick={() =>
                    dispatch({
                      type: 'confirm-waiting',
                      requestId: ownRequest.id,
                    })
                  }
                >
                  אישור המקום
                </PrimaryButton>
              )}
              {ownRequest.status !== 'joined' && (
                <PrimaryButton
                  variant="quiet"
                  onClick={() =>
                    dispatch({
                      type: 'cancel-ride-request',
                      requestId: ownRequest.id,
                    })
                  }
                >
                  ביטול בקשה
                </PrimaryButton>
              )}
              {ownRequest.status === 'joined' && (
                <PrimaryButton
                  variant="secondary"
                  onClick={() => {
                    if (window.confirm('לעזוב את הנסיעה?'))
                      dispatch({
                        type: 'cancel-ride-request',
                        requestId: ownRequest.id,
                      })
                  }}
                >
                  עזיבת הנסיעה
                </PrimaryButton>
              )}
            </div>
          ) : (
            <PrimaryButton
              disabled={isOwner || ride.status !== 'active' || !passengerRide}
              onClick={() =>
                dispatch({ type: 'request-ride', rideId: ride.id })
              }
            >
              {isOwner
                ? 'זו הנסיעה שלך'
                : !passengerRide
                  ? 'נסיעה להובלת חבילות בלבד'
                  : ride.seatsAvailable
                    ? 'בקשת הצטרפות'
                    : 'הצטרפות לרשימת המתנה'}
            </PrimaryButton>
          )}
          {isOwner && (
            <small className="field-hint">
              את הנסיעה שלך מנהלים בעמוד ״הנסיעות שלי״.
            </small>
          )}
        </Panel>
      </div>
      {canAdminister && (
        <Panel title="ניהול בקשות" className="requests-panel">
          <RequestList ride={ride} requests={requests} />
        </Panel>
      )}
    </div>
  )
}

export function MyRidesPage() {
  const { state, user, dispatch } = useApp()
  const [tab, setTab] = useState('published')
  if (!user) return null
  const communityIds = state.memberships
    .filter(
      (membership) =>
        membership.userId === user.id &&
        membership.status === 'approved' &&
        state.communities.some(
          (community) =>
            community.id === membership.communityId && community.active,
        ),
    )
    .map((membership) => membership.communityId)
  const published = state.rides.filter(
    (ride) =>
      ride.ownerId === user.id && communityIds.includes(ride.communityId),
  )
  const requests = state.rideRequests.filter(
    (request) =>
      request.userId === user.id &&
      communityIds.includes(
        state.rides.find((ride) => ride.id === request.rideId)?.communityId ??
          '',
      ),
  )
  const tabs = [
    {
      id: 'published',
      label: 'נסיעות שפרסמתי',
      count: published.filter((ride) => ride.status === 'active').length,
    },
    {
      id: 'joined',
      label: 'נסיעות שהצטרפתי אליהן',
      count: requests.filter((request) =>
        ['approved', 'joined'].includes(request.status),
      ).length,
    },
    {
      id: 'pending',
      label: 'בקשות ממתינות',
      count: published.reduce(
        (total, ride) =>
          total +
          state.rideRequests.filter(
            (request) =>
              request.rideId === ride.id && request.status === 'pending',
          ).length,
        0,
      ),
    },
    {
      id: 'waiting',
      label: 'רשימת המתנה',
      count: requests.filter((request) => request.status === 'waiting').length,
    },
  ]
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="הדרך שלך"
        title="הנסיעות שלי"
        description="ניהול נסיעות שפרסמת, בקשות והצטרפויות."
        action={
          <Link className="action-button action-primary" to="/rides/new">
            ＋ פרסום נסיעה
          </Link>
        }
      />
      <div className="tab-bar" role="tablist" aria-label="סינון הנסיעות שלי">
        {tabs.map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            className={tab === item.id ? 'tab-active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
            <span>{item.count}</span>
          </button>
        ))}
      </div>
      {tab === 'published' &&
        (published.length ? (
          <div className="my-ride-list">
            {published.map((ride) => (
              <Panel key={ride.id} className="my-ride-card">
                <div className="my-ride-card-top">
                  <div>
                    <StatusPill status={ride.status} />
                    <h2>
                      {ride.origin} <span>←</span> {ride.destination}
                    </h2>
                    <p>
                      {formatDate(ride.date)} · {ride.time} ·{' '}
                      {ride.seatsAvailable}/{ride.seatsTotal} מקומות פנויים
                    </p>
                  </div>
                  <Link className="text-action" to={`/rides/${ride.id}`}>
                    פרטים ←
                  </Link>
                </div>
                {ride.status === 'active' && (
                  <>
                    <RequestList
                      ride={ride}
                      requests={state.rideRequests.filter(
                        (request) =>
                          request.rideId === ride.id &&
                          ['pending', 'approved', 'joined', 'waiting'].includes(
                            request.status,
                          ),
                      )}
                    />
                    <div className="my-ride-actions">
                      <Link
                        className="action-button action-secondary"
                        to={`/rides/${ride.id}`}
                      >
                        פתיחת הנסיעה
                      </Link>
                      {hasDeparted(ride) && (
                        <PrimaryButton
                          onClick={() => {
                            if (
                              window.confirm(
                                'לסמן שהנסיעה הסתיימה? בקשות פתוחות ייסגרו.',
                              )
                            )
                              dispatch({
                                type: 'complete-ride',
                                rideId: ride.id,
                              })
                          }}
                        >
                          סיום נסיעה
                        </PrimaryButton>
                      )}
                      <PrimaryButton
                        variant="quiet"
                        onClick={() => {
                          if (
                            window.confirm(
                              'לבטל את הנסיעה? נוסעים עם בקשות מאושרות יקבלו עדכון.',
                            )
                          )
                            dispatch({ type: 'cancel-ride', rideId: ride.id })
                        }}
                      >
                        ביטול נסיעה
                      </PrimaryButton>
                    </div>
                  </>
                )}
              </Panel>
            ))}
          </div>
        ) : (
          <EmptyState
            title="עוד לא פרסמת נסיעה"
            description="יש לך מקום פנוי? פרסמי מסלול והקהילה תוכל להצטרף."
            action={
              <Link className="action-button action-primary" to="/rides/new">
                פרסום נסיעה
              </Link>
            }
          />
        ))}
      {tab === 'joined' && (
        <MyRequestList
          requests={requests.filter((request) =>
            ['approved', 'joined'].includes(request.status),
          )}
        />
      )}
      {tab === 'pending' &&
        (published.some((ride) =>
          state.rideRequests.some(
            (request) =>
              request.rideId === ride.id && request.status === 'pending',
          ),
        ) ? (
          <div className="my-ride-list">
            {published.map((ride) => {
              const pending = state.rideRequests.filter(
                (request) =>
                  request.rideId === ride.id && request.status === 'pending',
              )
              return pending.length ? (
                <Panel
                  key={ride.id}
                  title={`${ride.origin} ← ${ride.destination}`}
                >
                  <RequestList ride={ride} requests={pending} />
                </Panel>
              ) : null
            })}
          </div>
        ) : (
          <EmptyState
            title="אין בקשות שממתינות לאישור"
            description="בקשות הצטרפות לנסיעות שלך יופיעו כאן."
          />
        ))}
      {tab === 'waiting' && (
        <MyRequestList
          requests={requests.filter((request) => request.status === 'waiting')}
        />
      )}
    </div>
  )
}

function RideCard({ ride }: { ride: Ride }) {
  const { state, user } = useApp()
  const owner = state.users.find((item) => item.id === ride.ownerId)
  const existing = state.rideRequests.some(
    (request) =>
      request.rideId === ride.id &&
      request.userId === user?.id &&
      ['pending', 'approved', 'joined', 'waiting'].includes(request.status),
  )
  const rideKind = {
    passengers: 'נוסעים',
    parcels: 'חבילות',
    both: 'נוסעים וחבילות',
  }[ride.rideType]
  return (
    <article className="ride-card">
      <div className="ride-card-top">
        <span className="status-pill">{rideKind}</span>
        <span className="ride-price">{formatMoney(ride.price)}</span>
      </div>
      <div className="ride-card-route">
        <div>
          <i className="route-origin-dot" />
          <span>
            <small>{ride.originArea || 'מוצא'}</small>
            <strong>{ride.origin}</strong>
          </span>
        </div>
        <span className="route-line" />
        <div>
          <i className="route-destination-dot" />
          <span>
            <small>{ride.destinationArea || 'יעד'}</small>
            <strong>{ride.destination}</strong>
          </span>
        </div>
      </div>
      <div className="ride-card-meta">
        <span>▣ {formatDate(ride.date)}</span>
        <span>◷ {ride.time}</span>
        <span>
          {ride.rideType === 'parcels' ? '□' : '♙'} {ride.seatsAvailable} מקומות
        </span>
      </div>
      <div className="ride-card-footer">
        <div className="driver-mini">
          <span className="avatar">{owner?.name.slice(0, 1)}</span>
          <span>{owner?.name}</span>
        </div>
        <Link className="card-open-link" to={`/rides/${ride.id}`}>
          {existing ? 'הבקשה שלי' : 'לפרטים'} <span aria-hidden="true">←</span>
        </Link>
      </div>
    </article>
  )
}

function RideRow({ ride }: { ride: Ride }) {
  return (
    <Link className="compact-ride-row" to={`/rides/${ride.id}`}>
      <span className="compact-date">
        <b>{new Date(`${ride.date}T12:00:00`).getDate()}</b>
        <small>
          {new Intl.DateTimeFormat('he-IL', { month: 'short' }).format(
            new Date(`${ride.date}T12:00:00`),
          )}
        </small>
      </span>
      <span className="compact-route">
        <strong>
          {ride.origin} <i>←</i> {ride.destination}
        </strong>
        <small>
          {ride.time} · {ride.seatsAvailable} מקומות פנויים
        </small>
      </span>
      <span className="compact-price">{formatMoney(ride.price)}</span>
      <b className="compact-arrow">←</b>
    </Link>
  )
}

function RequestList({
  ride,
  requests,
}: {
  ride: Ride
  requests: {
    id: string
    userId: string
    seats: number
    status: RideRequestStatus
  }[]
}) {
  const { state, dispatch, user } = useApp()
  if (!requests.length)
    return <p className="muted-copy">עדיין אין בקשות הצטרפות.</p>
  return (
    <div className="request-list">
      {requests.map((request) => {
        const passenger = state.users.find((item) => item.id === request.userId)
        return (
          <div className="request-row" key={request.id}>
            <span className="avatar">{passenger?.name.slice(0, 1)}</span>
            <span className="request-person">
              <strong>{passenger?.name}</strong>
              <small>
                {passenger?.city && `${passenger.city} · `}
                {request.seats} נוסע/ת
              </small>
            </span>
            <StatusPill status={request.status} />
            {ride.ownerId === user?.id && request.status === 'pending' && (
              <div className="request-actions">
                <PrimaryButton
                  onClick={() =>
                    dispatch({
                      type: 'ride-decision',
                      requestId: request.id,
                      approved: true,
                    })
                  }
                >
                  אישור
                </PrimaryButton>
                <PrimaryButton
                  variant="quiet"
                  onClick={() =>
                    dispatch({
                      type: 'ride-decision',
                      requestId: request.id,
                      approved: false,
                    })
                  }
                >
                  דחייה
                </PrimaryButton>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function MyRequestList({ requests }: { requests: RideRequest[] }) {
  const { state, dispatch } = useApp()
  const rows = requests
    .map((request) => ({
      request,
      ride: state.rides.find((ride) => ride.id === request.rideId),
    }))
    .filter(
      (item): item is { request: (typeof requests)[number]; ride: Ride } =>
        Boolean(item.ride),
    )
  if (!rows.length)
    return (
      <EmptyState
        title="אין נסיעות בקטגוריה הזאת"
        description="כשתצטרפי לנסיעה או תשלחי בקשה, היא תופיע כאן."
        action={
          <Link className="action-button action-secondary" to="/rides">
            חיפוש נסיעות
          </Link>
        }
      />
    )
  return (
    <div className="my-ride-list">
      {rows.map(({ request, ride }) => (
        <Panel key={request.id} className="my-ride-card">
          <div className="my-ride-card-top">
            <div>
              <StatusPill status={request.status} />
              <h2>
                {ride.origin} <span>←</span> {ride.destination}
              </h2>
              <p>
                {formatDate(ride.date)} · {ride.time} ·{' '}
                {formatMoney(ride.price)}
              </p>
            </div>
            <Link className="text-action" to={`/rides/${ride.id}`}>
              פרטים ←
            </Link>
          </div>
          <div className="my-ride-actions">
            {request.status === 'waiting' && request.seatOffered && (
              <PrimaryButton
                onClick={() =>
                  dispatch({ type: 'confirm-waiting', requestId: request.id })
                }
              >
                אישור מקום שהתפנה
              </PrimaryButton>
            )}
            {['pending', 'approved', 'joined', 'waiting'].includes(
              request.status,
            ) && (
              <PrimaryButton
                variant="quiet"
                onClick={() => {
                  if (
                    window.confirm(
                      request.status === 'pending' ||
                        request.status === 'waiting'
                        ? 'לבטל את הבקשה?'
                        : 'לעזוב את הנסיעה?',
                    )
                  )
                    dispatch({
                      type: 'cancel-ride-request',
                      requestId: request.id,
                    })
                }}
              >
                {request.status === 'pending' || request.status === 'waiting'
                  ? 'ביטול בקשה'
                  : 'עזיבת הנסיעה'}
              </PrimaryButton>
            )}
          </div>
        </Panel>
      ))}
    </div>
  )
}
