import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '@/app/context'
import { isIsraeliMobile } from '@/lib/validation'
import {
  EmptyState,
  Feedback,
  FormField,
  PageHeading,
  Panel,
  PrimaryButton,
} from '@/components/ui/PageBits'

export function NotificationsPage() {
  const { state, user, dispatch } = useApp()
  if (!user) return null
  const notifications = state.notifications
    .filter((notice) => notice.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const unread = notifications.filter((notice) => !notice.read).length
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="מה חדש בדרך"
        title="מרכז ההתראות"
        description={`${unread} התראות שלא נקראו.`}
        action={
          unread > 0 && (
            <PrimaryButton
              variant="secondary"
              onClick={() => dispatch({ type: 'mark-all-notifications' })}
            >
              סימון הכול כנקרא
            </PrimaryButton>
          )
        }
      />
      {notifications.length ? (
        <Panel className="notifications-panel">
          <div className="notification-list">
            {notifications.map((notice) => (
              <Link
                className={`notification-item ${notice.read ? '' : 'notification-unread'}`}
                to={notice.href}
                key={notice.id}
                onClick={() =>
                  dispatch({
                    type: 'mark-notification',
                    notificationId: notice.id,
                  })
                }
              >
                <span className="notification-symbol">
                  {notice.title.includes('נסיעה')
                    ? '↔'
                    : notice.title.includes('קהילה')
                      ? '◎'
                      : '□'}
                </span>
                <span className="notification-body">
                  <strong>{notice.title}</strong>
                  <span>{notice.message}</span>
                  <time>
                    {new Intl.DateTimeFormat('he-IL', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(notice.createdAt))}
                  </time>
                </span>
                {!notice.read && (
                  <i className="unread-dot" aria-label="לא נקראה" />
                )}
              </Link>
            ))}
          </div>
        </Panel>
      ) : (
        <EmptyState
          icon="◉"
          title="עדיין אין התראות"
          description="עדכונים על נסיעות, משלוחים וקהילות יופיעו כאן."
        />
      )}
    </div>
  )
}

export function ProfilePage() {
  const { user, state, dispatch } = useApp()
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [city, setCity] = useState(user?.city ?? '')
  const [phoneVisible, setPhoneVisible] = useState(user?.phoneVisible ?? false)
  const [message, setMessage] = useState('')
  if (!user) return null
  const memberships = state.memberships.filter(
    (membership) =>
      membership.userId === user.id && membership.status === 'approved',
  )
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isIsraeliMobile(phone))
      return setMessage('יש להזין מספר טלפון ישראלי תקין.')
    setMessage('')
    const saved = await dispatch({
      type: 'update-profile',
      name: name.trim(),
      phone: phone.trim(),
      city: city.trim(),
      phoneVisible,
    })
    if (saved) setMessage('הפרטים נשמרו.')
  }
  return (
    <div className="page-content narrow-page">
      <PageHeading
        eyebrow="הפרטים שלך"
        title="הפרופיל שלי"
        description="עדכון פרטי קשר והעדפות פרטיות."
      />
      <Panel className="profile-panel">
        <div className="profile-identity">
          <span className="profile-avatar">{user.name.slice(0, 1)}</span>
          <div>
            <h2>{user.name}</h2>
            <span>
              {user.role === 'platform_admin'
                ? 'מנהלת מערכת'
                : user.role === 'community_admin'
                  ? 'מנהלת קהילה'
                  : 'חברת קהילה'}
            </span>
          </div>
        </div>
        <form className="form-stack" onSubmit={save}>
          {message && (
            <Feedback tone={message.includes('תקין') ? 'error' : 'success'}>
              {message}
            </Feedback>
          )}
          <FormField label="שם מלא" required>
            <input
              className="text-input"
              autoComplete="name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>
          <FormField label="אימייל">
            <input
              className="text-input input-disabled"
              type="email"
              value={user.email}
              disabled
            />
            <small className="field-hint">
              האימייל משמש לכניסה ולא ניתן לשנותו כאן.
            </small>
          </FormField>
          <FormField label="טלפון" required>
            <input
              className="text-input"
              type="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </FormField>
          <FormField label="עיר מגורים" required>
            <input
              className="text-input"
              autoComplete="address-level2"
              required
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
          </FormField>
          <label className="check-option privacy-option">
            <input
              type="checkbox"
              checked={phoneVisible}
              onChange={(event) => setPhoneVisible(event.target.checked)}
            />
            <span>
              <strong>הצגת הטלפון לחברות הקהילה</strong>
              <small>הפרטים גלויים רק לחברי קהילה שאושרו.</small>
            </span>
          </label>
          <PrimaryButton type="submit">שמירת שינויים</PrimaryButton>
        </form>
      </Panel>
      <Panel title="הקהילות שלי" className="profile-communities">
        <div className="profile-community-list">
          {memberships.map((membership) => {
            const community = state.communities.find(
              (item) => item.id === membership.communityId,
            )
            return community ? (
              <Link key={membership.id} to={`/communities/${community.id}`}>
                <span className="community-card-mark">
                  {community.city.slice(0, 1)}
                </span>
                <span>
                  <strong>{community.name}</strong>
                  <small>
                    {membership.role === 'admin'
                      ? 'מנהל/ת קהילה'
                      : 'חבר/ת קהילה'}
                  </small>
                </span>
                <b>←</b>
              </Link>
            ) : null
          })}
          {!memberships.length && (
            <EmptyState
              title="אין קהילות מאושרות עדיין"
              description="שלחי בקשת הצטרפות בעזרת קוד הזמנה."
              action={
                <Link className="text-action" to="/communities">
                  מעבר לקהילות ←
                </Link>
              }
            />
          )}
        </div>
      </Panel>
      <p className="security-note">
        <strong>הערת פרטיות:</strong> השם שלך גלוי לחברי הקהילות שלך. מנהלי
        הקהילה רואים גם את האימייל, הטלפון והעיר.
      </p>
    </div>
  )
}
