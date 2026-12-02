import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react'
import { useEffect, useRef } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: 'medium' | 'large'
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'medium',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`ui-button ui-button-${variant} ui-button-${size} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
}

export function Input({ label, id, className = '', ...props }: InputProps) {
  const inputId = id ?? props.name

  return (
    <label className="ui-field" htmlFor={inputId}>
      <span className="ui-label">{label}</span>
      <input id={inputId} className={`ui-input ${className}`} {...props} />
    </label>
  )
}

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function Card({ className = '', children, ...props }: CardProps) {
  return (
    <div className={`ui-card ${className}`} {...props}>
      {children}
    </div>
  )
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'green' | 'navy' | 'neutral'
  children: ReactNode
}

export function Badge({
  tone = 'green',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={`ui-badge ui-badge-${tone} ${className}`} {...props}>
      {children}
    </span>
  )
}

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: ModalProps) {
  const modalRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return

    const previousFocus = document.activeElement
    modalRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }

      if (event.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
        )
        const first = focusable.item(0)
        const last = focusable.item(focusable.length - 1)

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [onClose, open])

  if (!open) return null

  return (
    <div className="ui-modal-backdrop" onMouseDown={onClose}>
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="ui-modal"
        ref={modalRef}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        tabIndex={-1}
      >
        <div className="ui-modal-heading">
          <h2 id="modal-title">{title}</h2>
          <Button
            aria-label="סגירה"
            className="ui-modal-close"
            onClick={onClose}
            variant="ghost"
          >
            ×
          </Button>
        </div>
        {children}
      </section>
    </div>
  )
}

interface LoadingIndicatorProps {
  label?: string
}

export function LoadingIndicator({ label = 'טוענים' }: LoadingIndicatorProps) {
  return (
    <span aria-label={label} className="ui-spinner" role="status">
      <span className="sr-only">{label}</span>
    </span>
  )
}

interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function PageContainer({
  className = '',
  children,
  ...props
}: PageContainerProps) {
  return (
    <div className={`page-width ${className}`} {...props}>
      {children}
    </div>
  )
}
