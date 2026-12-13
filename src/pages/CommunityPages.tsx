import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDemo } from '@/app/context'
import {
  EmptyState,
  Feedback,
  FormField,
  PageHeading,
  Panel,
  PrimaryButton,
  StatusPill,
} from '@/components/ui/PageBits'

export function CommunitiesPage() {
  const { state, user, dispatch } = useDemo()
  const [inviteCode, setInviteCode] = useState('')
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  if (!user) return null
  const memberships = state.memberships.filter(
    (item) => item.userId === user.id,
  )
  const myCommunities = memberships
    .map((membership) => ({
      membership,
      community: state.communities.find(
        (item) => item.id === membership.communityId,
      ),
    }))
    .filter(
      (
        item,
      ): item is {
        membership: (typeof memberships)[number]
        community: NonNullable<typeof item.community>
      } => Boolean(item.community),
    )

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const community = state.communities.find(
      (item) =>
        item.active &&
        item.inviteCode.toLowerCase() === inviteCode.trim().toLowerCase(),
    )
    if (!community) {
      setFeedback({
        tone: 'error',
        text: 'קוד ההזמנה לא נמצא או שהקהילה אינה פעילה.',
      })
      return
    }
    if (
      memberships.some(
        (membership) =>
          membership.communityId === community.id &&
          membership.status !== 'rejected',
      )
    ) {
      setFeedback({
        tone: 'error',
        text: 'כבר קיימת בקשה או חברות בקהילה הזאת.',
      })
      return
    }
    dispatch({ type: 'join-community', inviteCode })
    setFeedback({
      tone: 'success',
      text: `בקשת ההצטרפות ל${community.name} נשלחה לאישור.`,
    })
    setInviteCode('')
  }

  return (
    <div className="page-content">
      <PageHeading
        eyebrow="הדרך משותפת"
        title="הקהילות שלי"
        description="כל קהילה היא מרחב נפרד של נסיעות ומשלוחים."
      />
      <div className="community-page-grid">
        <section className="community-cards">
          {myCommunities.length ? (
            myCommunities.map(({ membership, community }) => (
              <article className="community-card" key={membership.id}>
                <div className="community-card-top">
                  <span className="community-card-mark">
                    {community.city.slice(0, 1)}
                  </span>
                  <StatusPill status={membership.status} />
                </div>
                <span className="page-eyebrow">{community.city}</span>
                <h2>{community.name}</h2>
                <p>{community.description}</p>
                <div className="community-card-meta">
                  <span>
                    {
                      state.memberships.filter(
                        (item) =>
                          item.communityId === community.id &&
                          item.status === 'approved',
                      ).length
                    }{' '}
                    חברים
                  </span>
                  <span>
                    {
                      state.rides.filter(
                        (ride) =>
                          ride.communityId === community.id &&
                          ride.status === 'active',
                      ).length
                    }{' '}
                    נסיעות פתוחות
                  </span>
                </div>
                {membership.status === 'approved' ? (
                  <div className="button-row">
                    <Link
                      className="action-button action-secondary"
                      to={`/communities/${community.id}`}
                    >
                      פרטי קהילה
                    </Link>
                    <button
                      className={`action-button ${state.activeCommunityId === community.id ? 'action-selected' : 'action-quiet'}`}
                      type="button"
                      disabled={state.activeCommunityId === community.id}
                      onClick={() =>
                        dispatch({
                          type: 'set-community',
                          communityId: community.id,
                        })
                      }
                    >
                      {state.activeCommunityId === community.id
                        ? 'הקהילה הפעילה ✓'
                        : 'מעבר לקהילה'}
                    </button>
                  </div>
                ) : (
                  <p className="pending-note">
                    {membership.status === 'pending'
                      ? 'הבקשה ממתינה לאישור מנהל/ת הקהילה.'
                      : 'הבקשה נדחתה. ניתן לשלוח בקשה חדשה עם קוד הזמנה.'}
                  </p>
                )}
              </article>
            ))
          ) : (
            <EmptyState
              title="עדיין אין לך קהילה מאושרת"
              description="הצטרפי לקהילה עם קוד הזמנה, או המתיני לאישור הבקשה שלך."
            />
          )}
        </section>
        <Panel title="מצטרפים לקהילה" className="join-community-panel">
          <p>קוד ההזמנה מגיע מחבר/ת הקהילה או מהמנהל/ת שלה.</p>
          <form className="form-stack" onSubmit={join}>
            {feedback && (
              <Feedback tone={feedback.tone}>{feedback.text}</Feedback>
            )}
            <FormField label="קוד הזמנה" required>
              <input
                className="text-input invite-code-input"
                required
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
                placeholder="לדוגמה CENTER24"
              />
            </FormField>
            <PrimaryButton type="submit">בקשת הצטרפות</PrimaryButton>
          </form>
          <div className="community-code-hint">
            <span>קודי דמו לבדיקה</span>
            <div>
              {state.communities
                .filter((community) => community.active)
                .map((community) => (
                  <button
                    key={community.id}
                    type="button"
                    onClick={() => setInviteCode(community.inviteCode)}
                  >
                    <strong>{community.city}</strong>
                    <code>{community.inviteCode}</code>
                  </button>
                ))}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}

export function CommunityDetailsPage() {
  const { id = '' } = useParams()
  const { state, user, isMember, canManage } = useDemo()
  const community = state.communities.find((item) => item.id === id)
  if (!community || !user || !isMember(id))
    return (
      <div className="page-content">
        <EmptyState
          title="פרטי הקהילה אינם זמינים"
          description="אפשר לראות פרטי קהילה רק לאחר אישור החברות."
          action={
            <Link className="action-button action-secondary" to="/communities">
              חזרה לקהילות
            </Link>
          }
        />
      </div>
    )
  const members = state.memberships
    .filter(
      (membership) =>
        membership.communityId === id && membership.status === 'approved',
    )
    .map((membership) => ({
      membership,
      user: state.users.find((item) => item.id === membership.userId),
    }))
    .filter((item) => item.user)
  const rides = state.rides.filter(
    (ride) => ride.communityId === id && ride.status === 'active',
  )
  const parcels = state.parcels.filter(
    (parcel) =>
      parcel.communityId === id &&
      ['published', 'offer_received', 'offer_accepted', 'collected'].includes(
        parcel.status,
      ),
  )
  return (
    <div className="page-content">
      <Link className="back-link" to="/communities">
        → חזרה לקהילות
      </Link>
      <PageHeading
        eyebrow={community.city}
        title={community.name}
        description={community.description}
        action={
          canManage(id) && (
            <Link
              className="action-button action-secondary"
              to="/admin/community"
            >
              ניהול קהילה
            </Link>
          )
        }
      />
      <div className="community-stats">
        <div>
          <strong>{members.length}</strong>
          <span>חברות וחברים</span>
        </div>
        <div>
          <strong>{rides.length}</strong>
          <span>נסיעות פתוחות</span>
        </div>
        <div>
          <strong>{parcels.length}</strong>
          <span>משלוחים בתהליך</span>
        </div>
      </div>
      <Panel title="חברי הקהילה">
        <div className="member-grid">
          {members.map(({ membership, user: member }) => (
            <div className="member-card" key={membership.id}>
              <span className="avatar avatar-large">
                {member?.name.slice(0, 1)}
              </span>
              <span>
                <strong>{member?.name}</strong>
                <small>
                  {member?.city}
                  {membership.role === 'admin' ? ' · מנהל/ת קהילה' : ''}
                </small>
              </span>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="פעילות בקהילה" className="community-activity">
        <div className="activity-links">
          <Link to="/rides">
            <span>↔</span>
            <strong>נסיעות</strong>
            <small>{rides.length} פתוחות</small>
            <b>←</b>
          </Link>
          <Link to="/parcels">
            <span>□</span>
            <strong>בקשות משלוח</strong>
            <small>{parcels.length} פעילות</small>
            <b>←</b>
          </Link>
        </div>
      </Panel>
    </div>
  )
}

export function CommunityAdminPage() {
  const { state, user, dispatch, canManage } = useDemo()
  if (!user) return null
  const managedCommunities =
    user.role === 'platform_admin'
      ? state.communities
      : state.communities.filter((community) => canManage(community.id))
  if (!managedCommunities.length)
    return (
      <div className="page-content">
        <PageHeading
          eyebrow="ניהול"
          title="ניהול קהילה"
          description="המסך זמין למנהלות קהילה בלבד."
        />
        <EmptyState
          title="אין לך הרשאת ניהול קהילה"
          description="אפשר לבדוק את הממשק עם חשבון מנהלת הדמו: noa@trampist.demo."
        />
      </div>
    )
  const memberships = state.memberships.filter((membership) =>
    managedCommunities.some(
      (community) => community.id === membership.communityId,
    ),
  )
  const pending = memberships.filter(
    (membership) => membership.status === 'pending',
  )
  const approved = memberships.filter(
    (membership) => membership.status === 'approved',
  )
  return (
    <div className="page-content">
      <PageHeading
        eyebrow={managedCommunities
          .map((community) => community.name)
          .join(' · ')}
        title="ניהול קהילה"
        description="בקשות הצטרפות, חברים ופרטי הקהילה שבאחריותך."
      />
      {managedCommunities.length > 1 && (
        <div className="admin-community-list">
          {managedCommunities.map((community) => (
            <span className="community-admin-chip" key={community.id}>
              {community.name}
            </span>
          ))}
        </div>
      )}
      <div className="admin-summary">
        <div>
          <strong>{pending.length}</strong>
          <span>בקשות ממתינות</span>
        </div>
        <div>
          <strong>{approved.length}</strong>
          <span>חברות וחברים</span>
        </div>
        <div>
          <strong>{managedCommunities.length}</strong>
          <span>קהילות בניהולך</span>
        </div>
      </div>
      <Panel title="פרטי הקהילה">
        <div className="community-edit-list">
          {managedCommunities.map((community) => (
            <CommunityDetailsEditor key={community.id} community={community} />
          ))}
        </div>
      </Panel>
      <Panel
        title={`בקשות הצטרפות (${pending.length})`}
        className="admin-members-panel"
      >
        {pending.length ? (
          <div className="admin-member-list">
            {pending.map((membership) => (
              <MembershipRow
                key={membership.id}
                membership={membership}
                onDecision={(approved) =>
                  dispatch({
                    type: 'membership-decision',
                    membershipId: membership.id,
                    approved,
                  })
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="אין בקשות ממתינות"
            description="בקשות חדשות יופיעו כאן."
          />
        )}
      </Panel>
      <Panel
        title={`חברות וחברים (${approved.length})`}
        className="admin-members-panel"
      >
        {approved.length ? (
          <div className="admin-member-list">
            {approved.map((membership) => (
              <MembershipRow
                key={membership.id}
                membership={membership}
                onRemove={() => {
                  if (window.confirm('להסיר את החבר/ה מהקהילה?'))
                    dispatch({
                      type: 'remove-member',
                      membershipId: membership.id,
                    })
                }}
                removable={membership.userId !== user.id}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="הקהילה עוד ריקה"
            description="חברים שאושרו יופיעו כאן."
          />
        )}
      </Panel>
    </div>
  )
}

export function PlatformAdminPage() {
  const { state, user, dispatch } = useDemo()
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [description, setDescription] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [message, setMessage] = useState('')
  const [assignTo, setAssignTo] = useState('')
  const [assignCommunity, setAssignCommunity] = useState('')
  if (user?.role !== 'platform_admin')
    return (
      <div className="page-content">
        <EmptyState
          title="העמוד שמור למנהלות מערכת"
          description="אפשר לעבור לחשבון מנהלת הדמו דרך בורר החשבונות בסרגל העליון."
        />
      </div>
    )
  function createCommunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      state.communities.some(
        (item) =>
          item.inviteCode.toLowerCase() === inviteCode.trim().toLowerCase(),
      )
    )
      return setMessage('קוד הזמנה כבר קיים. יש לבחור קוד אחר.')
    dispatch({
      type: 'create-community',
      name: name.trim(),
      city: city.trim(),
      description: description.trim(),
      inviteCode: inviteCode.trim().toUpperCase(),
    })
    setName('')
    setCity('')
    setDescription('')
    setInviteCode('')
    setMessage('הקהילה נוצרה.')
  }
  function assignAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!assignTo || !assignCommunity) return
    dispatch({
      type: 'assign-admin',
      userId: assignTo,
      communityId: assignCommunity,
    })
    setMessage('הרשאת מנהל/ת הקהילה עודכנה.')
  }
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="כל הקהילות, דרך אחת"
        title="ניהול הפלטפורמה"
        description="ניהול קהילות, סטטוסים והרשאות מנהלות."
      />
      <div className="admin-summary">
        <div>
          <strong>{state.communities.length}</strong>
          <span>קהילות</span>
        </div>
        <div>
          <strong>
            {state.communities.filter((item) => item.active).length}
          </strong>
          <span>פעילות</span>
        </div>
        <div>
          <strong>{state.users.length}</strong>
          <span>משתמשים</span>
        </div>
      </div>
      {message && <Feedback tone="success">{message}</Feedback>}
      <div className="platform-admin-grid">
        <Panel title="פתיחת קהילה">
          <form className="form-stack" onSubmit={createCommunity}>
            <FormField label="שם הקהילה" required>
              <input
                className="text-input"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </FormField>
            <FormField label="עיר" required>
              <input
                className="text-input"
                required
                value={city}
                onChange={(event) => setCity(event.target.value)}
              />
            </FormField>
            <FormField label="תיאור קצר" required>
              <textarea
                className="text-input text-area"
                rows={2}
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </FormField>
            <FormField label="קוד הזמנה" required>
              <input
                className="text-input"
                required
                minLength={5}
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
              />
            </FormField>
            <PrimaryButton type="submit">＋ יצירת קהילה</PrimaryButton>
          </form>
        </Panel>
        <Panel title="שיוך מנהל/ת קהילה">
          <form className="form-stack" onSubmit={assignAdmin}>
            <FormField label="משתמש/ת" required>
              <select
                className="text-input"
                required
                value={assignTo}
                onChange={(event) => setAssignTo(event.target.value)}
              >
                <option value="">בחירת משתמש</option>
                {state.users.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.email}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="קהילה" required>
              <select
                className="text-input"
                required
                value={assignCommunity}
                onChange={(event) => setAssignCommunity(event.target.value)}
              >
                <option value="">בחירת קהילה</option>
                {state.communities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </FormField>
            <PrimaryButton type="submit">הקצאת הרשאה</PrimaryButton>
          </form>
        </Panel>
      </div>
      <Panel title="קהילות הפלטפורמה" className="platform-communities">
        <div className="platform-community-list">
          {state.communities.map((community) => (
            <CommunityAdminCard key={community.id} community={community} />
          ))}
        </div>
      </Panel>
      <Panel title={`משתמשים (${state.users.length})`}>
        <div className="platform-user-list">
          {state.users.map((item) => (
            <div className="platform-user-row" key={item.id}>
              <span className="avatar">{item.name.slice(0, 1)}</span>
              <span>
                <strong>{item.name}</strong>
                <small>
                  {item.email} · {item.city}
                </small>
              </span>
              <span className="role-label">
                {item.role === 'platform_admin'
                  ? 'מנהלת מערכת'
                  : item.role === 'community_admin'
                    ? 'מנהלת קהילה'
                    : 'משתמש/ת'}
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

function MembershipRow({
  membership,
  onDecision,
  onRemove,
  removable = false,
}: {
  membership: {
    id: string
    userId: string
    communityId: string
    status: string
    role: string
  }
  onDecision?: (approved: boolean) => void
  onRemove?: () => void
  removable?: boolean
}) {
  const { state } = useDemo()
  const member = state.users.find((item) => item.id === membership.userId)
  const community = state.communities.find(
    (item) => item.id === membership.communityId,
  )
  return (
    <div className="admin-member-row">
      <span className="avatar avatar-large">{member?.name.slice(0, 1)}</span>
      <span className="admin-member-info">
        <strong>{member?.name}</strong>
        <small>
          {member?.email} · {member?.city}
          {community ? ` · ${community.name}` : ''}
        </small>
      </span>
      {membership.status === 'pending' && onDecision && (
        <div className="request-actions">
          <PrimaryButton onClick={() => onDecision(true)}>אישור</PrimaryButton>
          <PrimaryButton variant="quiet" onClick={() => onDecision(false)}>
            דחייה
          </PrimaryButton>
        </div>
      )}
      {removable && onRemove && (
        <PrimaryButton variant="quiet" onClick={onRemove}>
          הסרה
        </PrimaryButton>
      )}
      {membership.role === 'admin' && <StatusPill status="approved" />}
    </div>
  )
}

function CommunityAdminCard({
  community,
}: {
  community: {
    id: string
    name: string
    city: string
    description: string
    inviteCode: string
    active: boolean
  }
}) {
  const { dispatch, state } = useDemo()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(community.name)
  const [city, setCity] = useState(community.city)
  const [description, setDescription] = useState(community.description)
  const [inviteCode, setInviteCode] = useState(community.inviteCode)
  const admins = state.memberships
    .filter(
      (item) =>
        item.communityId === community.id &&
        item.status === 'approved' &&
        item.role === 'admin',
    )
    .map((item) => state.users.find((user) => user.id === item.userId)?.name)
    .filter(Boolean)
  return (
    <div className="platform-community-row">
      <div className="platform-community-details">
        <span className="community-card-mark">
          {community.city.slice(0, 1)}
        </span>
        <div>
          <strong>{community.name}</strong>
          <small>
            {community.city} · קוד {community.inviteCode} ·{' '}
            {admins.length
              ? `מנהלים: ${admins.join(', ')}`
              : 'ללא מנהל/ת משויך/ת'}
          </small>
        </div>
        <StatusPill status={community.active ? 'active' : 'cancelled'} />
      </div>
      {editing && (
        <form
          className="community-edit-form"
          onSubmit={(event) => {
            event.preventDefault()
            const duplicate = state.communities.some(
              (item) =>
                item.id !== community.id &&
                item.inviteCode.toLowerCase() ===
                  inviteCode.trim().toLowerCase(),
            )
            if (duplicate) return
            dispatch({
              type: 'update-community',
              communityId: community.id,
              name,
              city,
              description,
              inviteCode,
              active: community.active,
            })
            setEditing(false)
          }}
        >
          <FormField label="שם">
            <input
              className="text-input"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </FormField>
          <FormField label="עיר">
            <input
              className="text-input"
              required
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
          </FormField>
          <FormField label="תיאור">
            <input
              className="text-input"
              required
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </FormField>
          <FormField label="קוד הזמנה">
            <input
              className="text-input"
              required
              minLength={5}
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
            />
          </FormField>
          <PrimaryButton type="submit">שמירה</PrimaryButton>
        </form>
      )}
      <div className="platform-row-actions">
        <button
          className="clear-button"
          type="button"
          onClick={() => setEditing(!editing)}
        >
          {editing ? 'ביטול עריכה' : 'עריכה'}
        </button>
        <PrimaryButton
          variant={community.active ? 'quiet' : 'secondary'}
          onClick={() =>
            dispatch({
              type: 'update-community',
              communityId: community.id,
              name: community.name,
              city: community.city,
              description: community.description,
              inviteCode: community.inviteCode,
              active: !community.active,
            })
          }
        >
          {community.active ? 'השבתה' : 'הפעלה'}
        </PrimaryButton>
      </div>
    </div>
  )
}

function CommunityDetailsEditor({
  community,
}: {
  community: { id: string; name: string; description: string }
}) {
  const { dispatch } = useDemo()
  const [name, setName] = useState(community.name)
  const [description, setDescription] = useState(community.description)
  const [saved, setSaved] = useState(false)
  return (
    <form
      className="community-details-editor"
      onSubmit={(event) => {
        event.preventDefault()
        dispatch({
          type: 'edit-community-details',
          communityId: community.id,
          name: name.trim(),
          description: description.trim(),
        })
        setSaved(true)
      }}
    >
      <strong>{community.name}</strong>
      <div className="form-grid">
        <FormField label="שם הקהילה">
          <input
            className="text-input"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
        <FormField label="תיאור">
          <input
            className="text-input"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>
      </div>
      <div className="button-row">
        <PrimaryButton type="submit" variant="secondary">
          שמירת פרטים
        </PrimaryButton>
        {saved && <span className="completed-label">נשמר ✓</span>}
      </div>
    </form>
  )
}
