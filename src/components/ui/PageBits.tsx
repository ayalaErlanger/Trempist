import { useState, type InputHTMLAttributes, type ReactNode } from 'react'

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="page-eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-heading-action">{action}</div>}
    </div>
  )
}

export function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || action) && (
        <div className="panel-heading">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const statusNames: Record<string, string> = {
  active: 'פתוחה',
  published: 'מחכה לשליח/ה',
  offer_received: 'התקבלה הצעה',
  offer_accepted: 'הצעה אושרה',
  collected: 'נאספה',
  delivered: 'נמסרה',
  cancelled: 'בוטלה',
  completed: 'הסתיימה',
  pending: 'ממתין לאישור',
  approved: 'אושרה',
  rejected: 'נדחתה',
  waiting: 'ברשימת המתנה',
  joined: 'הצטרפת',
  accepted: 'התקבלה',
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={`status-pill status-${status}`}>
      {statusNames[status] ?? status}
    </span>
  )
}

export function EmptyState({
  icon = '↗',
  title,
  description,
  action,
}: {
  icon?: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">
        {icon}
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function FormField({
  label,
  required,
  hint,
  children,
}: {
  label: string
  required?: boolean
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="form-field">
      <span className="field-label">
        {label}
        {required && <b aria-hidden="true"> *</b>}
      </span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  )
}

export function PasswordInput({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false)
  const label = visible ? 'הסתרת הסיסמה' : 'הצגת הסיסמה'

  return (
    <span className="password-input-wrap">
      <input
        {...props}
        className={`text-input ${className}`}
        type={visible ? 'text' : 'password'}
      />
      <button
        type="button"
        className="password-toggle"
        aria-label={label}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? 'הסתר' : 'הצגה'}
      </button>
    </span>
  )
}

export function Feedback({
  tone,
  children,
}: {
  tone: 'success' | 'error' | 'info'
  children: ReactNode
}) {
  return (
    <p
      className={`feedback feedback-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {children}
    </p>
  )
}

export function PrimaryButton({
  children,
  variant = 'primary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'quiet'
}) {
  return (
    <button className={`action-button action-${variant}`} {...props}>
      {children}
    </button>
  )
}
