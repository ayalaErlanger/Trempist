import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useApp } from '@/app/context'
import type { ParcelRequest } from '@/services/types'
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
import { localDateValue } from '@/lib/validation'

export function ParcelSearchPage() {
  const { state, activeCommunity, user } = useApp()
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [availableOnly, setAvailableOnly] = useState(true)
  const parcels = state.parcels
    .filter((parcel) => {
      if (!activeCommunity?.active) return false
      if (parcel.communityId !== activeCommunity?.id) return false
      if (parcel.requesterId === user?.id) return false
      if (
        availableOnly &&
        !['published', 'offer_received'].includes(parcel.status)
      )
        return false
      if (origin && !parcel.origin.includes(origin.trim())) return false
      if (destination && !parcel.destination.includes(destination.trim()))
        return false
      return true
    })
    .sort((a, b) => a.pickupDate.localeCompare(b.pickupDate))
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="מקום פנוי בתא המטען"
        title="חבילות בדרך"
        description={`בקשות משלוח של ${activeCommunity?.name ?? 'הקהילה שלך'}.`}
        action={
          <Link className="action-button action-primary" to="/parcels/new">
            ＋ בקשת משלוח
          </Link>
        }
      />
      <Panel className="search-panel">
        <div className="parcel-search-form">
          <FormField label="מאיפה אוספים?">
            <input
              className="text-input"
              placeholder="עיר מוצא"
              value={origin}
              onChange={(event) => setOrigin(event.target.value)}
            />
          </FormField>
          <span className="search-arrow">←</span>
          <FormField label="לאן מוסרים?">
            <input
              className="text-input"
              placeholder="עיר יעד"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
          </FormField>
          <label className="check-option check-inline">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) => setAvailableOnly(event.target.checked)}
            />
            <span>רק בקשות פתוחות להצעה</span>
          </label>
          <button
            className="clear-button"
            type="button"
            onClick={() => {
              setOrigin('')
              setDestination('')
              setAvailableOnly(false)
            }}
          >
            ניקוי סינון
          </button>
        </div>
      </Panel>
      <div className="results-heading">
        <div>
          <span className="page-eyebrow">נוסעים באותה דרך</span>
          <h2>{parcels.length} בקשות משלוח</h2>
        </div>
      </div>
      {parcels.length ? (
        <div className="parcel-grid">
          {parcels.map((parcel) => (
            <ParcelCard key={parcel.id} parcel={parcel} />
          ))}
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="□"
            title="אין בקשות משלוח שמתאימות כרגע"
            description="אפשר לשנות את הסינון או לבדוק שוב בהמשך."
            action={
              <Link className="text-action" to="/parcels/new">
                בקשת משלוח חדשה ←
              </Link>
            }
          />
        </Panel>
      )}
    </div>
  )
}

export function PublishParcelPage() {
  const { activeCommunity, user, dispatch } = useApp()
  const today = localDateValue()
  const [origin, setOrigin] = useState(user?.city ?? '')
  const [destination, setDestination] = useState('')
  const [pickupAddress, setPickupAddress] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [pickupDate, setPickupDate] = useState('')
  const [deliveryDate, setDeliveryDate] = useState('')
  const [description, setDescription] = useState('')
  const [paid, setPaid] = useState(false)
  const [price, setPrice] = useState('')
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(
    null,
  )
  const [error, setError] = useState('')
  const [published, setPublished] = useState(false)

  function uploadImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 2_000_000
    ) {
      setError('יש לבחור תמונת JPG, PNG או WebP בגודל של עד 2MB.')
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => setPhoto({ file, preview: String(reader.result) })
    reader.readAsDataURL(file)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeCommunity)
      return setError('צריך לבחור קהילה מאושרת לפני פרסום בקשה.')
    if (pickupDate < today || deliveryDate < pickupDate)
      return setError(
        'יש לבחור תאריכים עתידיים, ותאריך המסירה לא יכול להיות לפני האיסוף.',
      )
    if (paid && (!Number.isFinite(Number(price)) || Number(price) < 0))
      return setError('יש להזין מחיר תקין ללא סכום שלילי.')
    setError('')
    const created = await dispatch({
      type: 'create-parcel',
      photo: photo?.file ?? null,
      parcel: {
        communityId: activeCommunity.id,
        origin: origin.trim(),
        destination: destination.trim(),
        pickupAddress: pickupAddress.trim(),
        deliveryAddress: deliveryAddress.trim(),
        pickupDate,
        deliveryDate,
        description: description.trim(),
        price: paid ? Number(price) : null,
      },
    })
    if (created) setPublished(true)
  }

  return (
    <div className="page-content narrow-page">
      <PageHeading
        eyebrow="משהו קטן בדרך"
        title="בקשת משלוח"
        description="מפרסמים בקשה בקהילה, ומי שכבר נוסע לשם יוכל להציע עזרה."
      />
      <Panel className="form-panel">
        {published ? (
          <div className="success-state">
            <span className="confirmation-mark">✓</span>
            <h2>בקשת המשלוח פורסמה</h2>
            <p>נעדכן אותך כשיגיעו הצעות מהקהילה.</p>
            <Link className="action-button action-primary" to="/my-parcels">
              לבקשות שלי
            </Link>
          </div>
        ) : (
          <form className="form-stack" onSubmit={submit}>
            {error && <Feedback tone="error">{error}</Feedback>}
            <div className="form-section-title">
              <span>01</span>
              <div>
                <h2>מסלול החבילה</h2>
                <p>היכן אוספים והיכן מוסרים?</p>
              </div>
            </div>
            <div className="form-grid">
              <FormField label="עיר איסוף" required>
                <input
                  className="text-input"
                  required
                  value={origin}
                  onChange={(event) => setOrigin(event.target.value)}
                />
              </FormField>
              <FormField label="עיר מסירה" required>
                <input
                  className="text-input"
                  required
                  value={destination}
                  onChange={(event) => setDestination(event.target.value)}
                />
              </FormField>
              <FormField label="כתובת איסוף" required>
                <input
                  className="text-input"
                  required
                  value={pickupAddress}
                  onChange={(event) => setPickupAddress(event.target.value)}
                />
              </FormField>
              <FormField label="כתובת מסירה" required>
                <input
                  className="text-input"
                  required
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                />
              </FormField>
            </div>
            <div className="form-section-title">
              <span>02</span>
              <div>
                <h2>פרטי החבילה</h2>
                <p>תיאום ציפיות עוזר לכולם.</p>
              </div>
            </div>
            <div className="form-grid">
              <FormField label="מועד איסוף מועדף" required>
                <input
                  className="text-input"
                  type="date"
                  min={today}
                  required
                  value={pickupDate}
                  onChange={(event) => setPickupDate(event.target.value)}
                />
              </FormField>
              <FormField label="מועד מסירה מועדף" required>
                <input
                  className="text-input"
                  type="date"
                  min={pickupDate || today}
                  required
                  value={deliveryDate}
                  onChange={(event) => setDeliveryDate(event.target.value)}
                />
              </FormField>
            </div>
            <FormField
              label="תיאור החבילה"
              required
              hint="בלי פריטים אסורים או מידע רגיש."
            >
              <textarea
                className="text-input text-area"
                rows={4}
                maxLength={400}
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="גודל, שבריריות וכל פרט שימושי..."
              />
            </FormField>
            <FormField
              label="תמונה (רשות)"
              hint="JPG, PNG או WebP עד 2MB. גלויה לחברי הקהילה בלבד."
            >
              <input
                className="file-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={uploadImage}
              />
            </FormField>
            {photo && (
              <div className="image-preview">
                <img src={photo.preview} alt="תצוגה מקדימה של החבילה" />
                <button
                  type="button"
                  className="clear-button"
                  onClick={() => setPhoto(null)}
                >
                  הסרת תמונה
                </button>
              </div>
            )}
            <fieldset className="choice-fieldset">
              <legend>השתתפות בהוצאות</legend>
              <label className="choice-option">
                <input
                  type="radio"
                  checked={!paid}
                  onChange={() => setPaid(false)}
                />{' '}
                ללא תשלום
              </label>
              <label className="choice-option">
                <input
                  type="radio"
                  checked={paid}
                  onChange={() => setPaid(true)}
                />{' '}
                משלוח בתשלום
              </label>
              {paid && (
                <FormField label="סכום מוצע (₪)" required>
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
            <div className="form-footer-note">
              הבקשה תופיע לחברות{' '}
              <strong>{activeCommunity?.name ?? 'הקהילה הפעילה'}</strong>
            </div>
            <PrimaryButton type="submit">
              פרסום בקשת משלוח <span aria-hidden="true">←</span>
            </PrimaryButton>
          </form>
        )}
      </Panel>
    </div>
  )
}

export function ParcelDetailsPage() {
  const { id = '' } = useParams()
  const { state, user, dispatch, isMember } = useApp()
  const parcel = state.parcels.find((item) => item.id === id)
  const [message, setMessage] = useState('')
  const [offerPrice, setOfferPrice] = useState('')
  if (!parcel || !isMember(parcel.communityId))
    return (
      <div className="page-content">
        <EmptyState
          title="הבקשה לא זמינה"
          description="ייתכן שהבקשה הוסרה או שאינך חברה בקהילה שבה פורסמה."
          action={
            <Link className="action-button action-secondary" to="/parcels">
              חזרה למשלוחים
            </Link>
          }
        />
      </div>
    )
  const requester = state.users.find((item) => item.id === parcel.requesterId)
  const offers = state.deliveryOffers.filter(
    (offer) => offer.parcelId === parcel.id,
  )
  const acceptedOffer = offers.find((offer) => offer.status === 'accepted')
  const ownOffer = offers.find(
    (offer) =>
      offer.providerId === user?.id &&
      ['pending', 'accepted'].includes(offer.status),
  )
  const isRequester = user?.id === parcel.requesterId
  const isProvider = acceptedOffer?.providerId === user?.id

  function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void dispatch({
      type: 'make-offer',
      parcelId: id,
      message: message.trim(),
      price: offerPrice ? Number(offerPrice) : null,
    })
  }

  return (
    <div className="page-content narrow-page">
      <Link className="back-link" to="/parcels">
        → חזרה לבקשות
      </Link>
      <PageHeading
        eyebrow={
          state.communities.find((item) => item.id === parcel.communityId)?.name
        }
        title={`${parcel.origin} ← ${parcel.destination}`}
        description={`איסוף ${formatDate(parcel.pickupDate)} · מסירה עד ${formatDate(parcel.deliveryDate)}`}
        action={<StatusPill status={parcel.status} />}
      />
      <div className="details-layout">
        <Panel className="parcel-detail-main">
          {parcel.imageUrl && (
            <img
              className="parcel-detail-image"
              src={parcel.imageUrl}
              alt="תמונת החבילה"
            />
          )}
          <div className="route-visual">
            <div>
              <i className="route-origin-dot" />
              <span>
                <small>איסוף מ</small>
                <strong>{parcel.origin}</strong>
                <small>{parcel.pickupAddress}</small>
              </span>
            </div>
            <span className="route-dashed" />
            <div>
              <i className="route-destination-dot" />
              <span>
                <small>מסירה אל</small>
                <strong>{parcel.destination}</strong>
                <small>{parcel.deliveryAddress}</small>
              </span>
            </div>
          </div>
          <div className="detail-facts">
            <div>
              <small>איסוף מועדף</small>
              <strong>{formatDate(parcel.pickupDate)}</strong>
            </div>
            <div>
              <small>מסירה עד</small>
              <strong>{formatDate(parcel.deliveryDate)}</strong>
            </div>
            <div>
              <small>השתתפות בהוצאות</small>
              <strong>{formatMoney(parcel.price)}</strong>
            </div>
          </div>
          <div className="description-block">
            <h2>על החבילה</h2>
            <p>{parcel.description}</p>
          </div>
          <div className="driver-line">
            <span className="avatar avatar-large">
              {requester?.name.slice(0, 1)}
            </span>
            <span>
              <small>מבקש/ת המשלוח</small>
              <strong>{requester?.name}</strong>
            </span>
          </div>
        </Panel>
        <Panel
          title={
            isRequester ? `הצעות שהתקבלו (${offers.length})` : 'הצעת הובלה'
          }
          className="join-panel"
        >
          {isRequester ? (
            offers.length ? (
              <div className="offer-list">
                {offers.map((offer) => {
                  const provider = state.users.find(
                    (item) => item.id === offer.providerId,
                  )
                  return (
                    <div className="offer-card" key={offer.id}>
                      <div className="offer-person">
                        <span className="avatar">
                          {provider?.name.slice(0, 1)}
                        </span>
                        <span>
                          <strong>{provider?.name}</strong>
                          <small>{formatMoney(offer.price)}</small>
                        </span>
                        <StatusPill status={offer.status} />
                      </div>
                      <p>{offer.message}</p>
                      {offer.status === 'pending' && (
                        <div className="button-row">
                          <PrimaryButton
                            onClick={() =>
                              dispatch({
                                type: 'offer-decision',
                                offerId: offer.id,
                                accepted: true,
                              })
                            }
                          >
                            בחירת ההצעה
                          </PrimaryButton>
                          <PrimaryButton
                            variant="quiet"
                            onClick={() =>
                              dispatch({
                                type: 'offer-decision',
                                offerId: offer.id,
                                accepted: false,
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
            ) : (
              <p className="muted-copy">
                כששליחים מהקהילה יציעו עזרה, ההצעות יופיעו כאן.
              </p>
            )
          ) : ownOffer ? (
            <div className="own-request-state">
              <StatusPill status={ownOffer.status} />
              <p>כבר שלחת הצעה לבקשה הזאת.</p>
              {ownOffer.status === 'pending' && (
                <PrimaryButton
                  variant="quiet"
                  onClick={() =>
                    dispatch({ type: 'cancel-offer', offerId: ownOffer.id })
                  }
                >
                  ביטול ההצעה
                </PrimaryButton>
              )}
            </div>
          ) : isProvider ? (
            <p>ההצעה שלך התקבלה. אפשר לעדכן את מצב המשלוח בהצעות ההובלה שלך.</p>
          ) : ['published', 'offer_received'].includes(parcel.status) ? (
            <form className="form-stack" onSubmit={submitOffer}>
              <FormField label="הודעה למבקש/ת" required>
                <textarea
                  className="text-input text-area"
                  rows={3}
                  required
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="מתי ואיך אפשר לתאם?"
                />
              </FormField>
              <FormField label="מחיר מוצע (₪)" hint="רשות">
                <input
                  className="text-input"
                  type="number"
                  min="0"
                  step="1"
                  value={offerPrice}
                  onChange={(event) => setOfferPrice(event.target.value)}
                />
              </FormField>
              <PrimaryButton type="submit" disabled={Boolean(ownOffer)}>
                שליחת הצעת הובלה
              </PrimaryButton>
            </form>
          ) : (
            <p className="muted-copy">הבקשה אינה פתוחה להצעות חדשות.</p>
          )}
        </Panel>
      </div>
      {isRequester &&
        ['published', 'offer_received'].includes(parcel.status) && (
          <Panel title="ניהול הבקשה">
            <PrimaryButton
              variant="quiet"
              onClick={() => {
                if (
                  window.confirm('לבטל את בקשת המשלוח? הצעות ממתינות ייסגרו.')
                )
                  dispatch({ type: 'cancel-parcel', parcelId: parcel.id })
              }}
            >
              ביטול בקשת המשלוח
            </PrimaryButton>
          </Panel>
        )}
      {isProvider && (
        <Panel title="עדכון משלוח">
          <div className="button-row">
            {parcel.status === 'offer_accepted' && (
              <PrimaryButton
                onClick={() =>
                  dispatch({
                    type: 'delivery-status',
                    parcelId: parcel.id,
                    status: 'collected',
                  })
                }
              >
                סימון כחבילה שנאספה
              </PrimaryButton>
            )}
            {parcel.status === 'collected' && (
              <PrimaryButton
                onClick={() =>
                  dispatch({
                    type: 'delivery-status',
                    parcelId: parcel.id,
                    status: 'delivered',
                  })
                }
              >
                סימון כחבילה שנמסרה
              </PrimaryButton>
            )}
          </div>
        </Panel>
      )}
    </div>
  )
}

export function MyParcelsPage() {
  const { state, user, isMember } = useApp()
  if (!user) return null
  const parcels = state.parcels.filter(
    (parcel) => parcel.requesterId === user.id && isMember(parcel.communityId),
  )
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="הבקשות שלך"
        title="החבילות שלי"
        description="בקשות משלוח והצעות שקיבלת."
        action={
          <Link className="action-button action-primary" to="/parcels/new">
            ＋ בקשת משלוח
          </Link>
        }
      />
      {parcels.length ? (
        <div className="my-ride-list">
          {parcels.map((parcel) => {
            const offers = state.deliveryOffers.filter(
              (offer) => offer.parcelId === parcel.id,
            )
            return (
              <Panel className="my-ride-card" key={parcel.id}>
                <div className="my-ride-card-top">
                  <div>
                    <StatusPill status={parcel.status} />
                    <h2>
                      {parcel.origin} <span>←</span> {parcel.destination}
                    </h2>
                    <p>
                      {formatDate(parcel.pickupDate)} · {offers.length} הצעות ·{' '}
                      {formatMoney(parcel.price)}
                    </p>
                  </div>
                  <Link className="text-action" to={`/parcels/${parcel.id}`}>
                    צפייה והצעות ←
                  </Link>
                </div>
              </Panel>
            )
          })}
        </div>
      ) : (
        <EmptyState
          title="עוד לא פרסמת בקשת משלוח"
          description="פרסמי בקשה והקהילה תעזור לה להעביר את הדרך."
          action={
            <Link className="action-button action-primary" to="/parcels/new">
              בקשת משלוח
            </Link>
          }
        />
      )}
    </div>
  )
}

export function DeliveryOffersPage() {
  const { state, user, dispatch, isMember } = useApp()
  if (!user) return null
  const offers = state.deliveryOffers.filter(
    (offer) =>
      offer.providerId === user.id &&
      isMember(
        state.parcels.find((parcel) => parcel.id === offer.parcelId)
          ?.communityId ?? '',
      ),
  )
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="הדרך שעוזרת לאחרים"
        title="הצעות ההובלה שלי"
        description="מעקב אחר הצעות ששלחת ומשלוחים שקיבלת על עצמך."
        action={
          <Link className="action-button action-secondary" to="/parcels">
            חיפוש חבילות
          </Link>
        }
      />
      {offers.length ? (
        <div className="my-ride-list">
          {offers.map((offer) => {
            const parcel = state.parcels.find(
              (item) => item.id === offer.parcelId,
            )
            if (!parcel) return null
            return (
              <Panel className="my-ride-card" key={offer.id}>
                <div className="my-ride-card-top">
                  <div>
                    <StatusPill status={offer.status} />
                    <h2>
                      {parcel.origin} <span>←</span> {parcel.destination}
                    </h2>
                    <p>
                      {formatDate(parcel.pickupDate)} ·{' '}
                      {formatMoney(offer.price)}
                    </p>
                  </div>
                  <Link className="text-action" to={`/parcels/${parcel.id}`}>
                    פרטים ←
                  </Link>
                </div>
                <p className="offer-message">{offer.message}</p>
                {offer.status === 'pending' && (
                  <div className="my-ride-actions">
                    <PrimaryButton
                      variant="quiet"
                      onClick={() =>
                        dispatch({ type: 'cancel-offer', offerId: offer.id })
                      }
                    >
                      ביטול הצעה
                    </PrimaryButton>
                  </div>
                )}
                {offer.status === 'accepted' && (
                  <div className="my-ride-actions">
                    {parcel.status === 'offer_accepted' && (
                      <Link
                        className="action-button action-primary"
                        to={`/parcels/${parcel.id}`}
                      >
                        תיאום ועדכון איסוף
                      </Link>
                    )}
                    {parcel.status === 'collected' && (
                      <Link
                        className="action-button action-primary"
                        to={`/parcels/${parcel.id}`}
                      >
                        עדכון מסירה
                      </Link>
                    )}
                    {parcel.status === 'delivered' && (
                      <span className="completed-label">המשלוח הושלם ✓</span>
                    )}
                  </div>
                )}
              </Panel>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon="⇢"
          title="עדיין לא שלחת הצעת הובלה"
          description="חפשי חבילה בדרך שלך והציעי להעביר אותה."
          action={
            <Link className="action-button action-primary" to="/parcels">
              לצפייה בחבילות
            </Link>
          }
        />
      )}
    </div>
  )
}

function ParcelCard({ parcel }: { parcel: ParcelRequest }) {
  const { state, user } = useApp()
  const requester = state.users.find((item) => item.id === parcel.requesterId)
  const offered = state.deliveryOffers.some(
    (offer) =>
      offer.parcelId === parcel.id &&
      offer.providerId === user?.id &&
      ['pending', 'accepted'].includes(offer.status),
  )
  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <span className="parcel-symbol">□</span>
        <StatusPill status={parcel.status} />
        <span className="ride-price">{formatMoney(parcel.price)}</span>
      </div>
      <div className="parcel-route">
        <div>
          <small>איסוף</small>
          <strong>{parcel.origin}</strong>
          <span>{parcel.pickupAddress}</span>
        </div>
        <i aria-hidden="true">←</i>
        <div>
          <small>מסירה</small>
          <strong>{parcel.destination}</strong>
          <span>{parcel.deliveryAddress}</span>
        </div>
      </div>
      <p className="parcel-description">{parcel.description}</p>
      <div className="ride-card-meta">
        <span>▣ {formatDate(parcel.pickupDate)}</span>
        <span>עד {formatDate(parcel.deliveryDate)}</span>
      </div>
      <div className="ride-card-footer">
        <div className="driver-mini">
          <span className="avatar">{requester?.name.slice(0, 1)}</span>
          <span>{requester?.name}</span>
        </div>
        <Link className="card-open-link" to={`/parcels/${parcel.id}`}>
          {offered ? 'ההצעה שלי' : 'פרטים והצעה'}{' '}
          <span aria-hidden="true">←</span>
        </Link>
      </div>
    </article>
  )
}
