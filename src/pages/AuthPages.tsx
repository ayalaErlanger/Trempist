import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  changePassword,
  sendPasswordReset,
  signIn,
  signUp,
} from '@/services/auth'
import { describeError } from '@/services/messages'
import { isIsraeliMobile } from '@/lib/validation'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { Feedback, FormField, PrimaryButton } from '@/components/ui/PageBits'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signIn(email, password)
      navigate('/dashboard')
    } catch (cause) {
      setError(describeError(cause))
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      eyebrow="טוב שחזרת"
      title="נפגשים בדרך."
      description="התחברות לחשבון TRAMPIST שלך."
    >
      <form className="form-stack" onSubmit={submit}>
        {error && <Feedback tone="error">{error}</Feedback>}
        <FormField label="כתובת אימייל" required>
          <input
            className="text-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <FormField label="סיסמה" required>
          <input
            className="text-input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        <div className="form-inline-between">
          <Link to="/recover">שכחת סיסמה?</Link>
        </div>
        <PrimaryButton type="submit" disabled={busy}>
          כניסה לחשבון <span aria-hidden="true">←</span>
        </PrimaryButton>
      </form>
      <p className="auth-bottom-copy">
        עוד לא הצטרפת? <Link to="/register">יצירת חשבון</Link>
      </p>
    </AuthLayout>
  )
}

export function AdminSetupPage() {
  const [setupSecret, setSetupSecret] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!isSupabaseConfigured || !supabase) {
      setError('השרת האמיתי אינו מוגדר.')
      return
    }
    if (password.length < 6) {
      setError('הסיסמה צריכה להכיל לפחות 6 תווים.')
      return
    }

    setLoading(true)
    const { error: setupError } = await supabase.functions.invoke(
      'bootstrap-platform-admin',
      {
        body: {
          setupSecret,
          name: name.trim(),
          email: email.trim(),
          password,
        },
      },
    )
    if (setupError) {
      setError(setupError.message)
      setLoading(false)
      return
    }

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    setLoading(false)
    if (loginError) {
      setError(loginError.message)
      return
    }
    navigate('/dashboard')
  }

  return (
    <AuthLayout
      eyebrow="הגדרת מערכת"
      title="יצירת מנהל מערכת."
      description="מסך חד־פעמי ליצירת החשבון הראשון של מנהל המערכת."
    >
      <form className="form-stack" onSubmit={submit}>
        {error && <Feedback tone="error">{error}</Feedback>}
        <FormField label="מפתח הגדרה חד־פעמי" required>
          <input
            className="text-input"
            type="password"
            autoComplete="off"
            required
            value={setupSecret}
            onChange={(event) => setSetupSecret(event.target.value)}
          />
        </FormField>
        <FormField label="שם מנהל/ת המערכת" required>
          <input
            className="text-input"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
        <FormField label="אימייל" required>
          <input
            className="text-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <FormField label="סיסמה" required hint="לפחות 6 תווים">
          <input
            className="text-input"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        <PrimaryButton type="submit" disabled={loading}>
          {loading ? 'יוצר חשבון...' : 'יצירת מנהל מערכת'}
        </PrimaryButton>
      </form>
      <p className="auth-bottom-copy">
        <Link to="/login">חזרה להתחברות</Link>
      </p>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [complete, setComplete] = useState<'confirm-email' | 'ready' | null>(
    null,
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 6)
      return setError('הסיסמה צריכה להכיל לפחות 6 תווים.')
    if (!isIsraeliMobile(phone))
      return setError('יש להזין מספר טלפון ישראלי תקין.')
    setError('')
    setBusy(true)
    try {
      const mustConfirm = await signUp({
        name,
        email,
        phone,
        city,
        password,
        inviteCode,
      })
      setComplete(mustConfirm ? 'confirm-email' : 'ready')
    } catch (cause) {
      setError(describeError(cause))
    } finally {
      setBusy(false)
    }
  }

  if (complete)
    return (
      <AuthLayout
        eyebrow="עוד צעד אחד"
        title="נרשמת בהצלחה."
        description="החשבון שלך נוצר."
      >
        <div className="confirmation-box">
          <span className="confirmation-mark">✓</span>
          {complete === 'confirm-email' ? (
            <>
              <h2>נשאר לאשר את האימייל</h2>
              <p>
                שלחנו קישור אישור אל <bdi>{email}</bdi>. אחרי האישור והכניסה,
                בקשת ההצטרפות תישלח למנהל/ת הקהילה.
              </p>
              <Link className="action-button action-primary" to="/login">
                למעבר לכניסה
              </Link>
            </>
          ) : (
            <>
              <h2>אפשר להתחיל</h2>
              <p>
                את מצב הבקשה להצטרף לקהילה אפשר לראות בעמוד הקהילות. הנסיעות
                יוצגו לאחר אישור מנהל/ת הקהילה.
              </p>
              <Link className="action-button action-primary" to="/communities">
                למעבר לקהילות
              </Link>
            </>
          )}
        </div>
      </AuthLayout>
    )

  return (
    <AuthLayout
      eyebrow="מצטרפים לדרך"
      title="יש מקום גם לך."
      description="פותחים חשבון ומבקשים להצטרף לקהילה."
    >
      <form className="form-stack form-grid" onSubmit={submit}>
        {error && <Feedback tone="error">{error}</Feedback>}
        <FormField label="שם מלא" required>
          <input
            className="text-input"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
        <FormField label="טלפון" required>
          <input
            className="text-input"
            type="tel"
            autoComplete="tel"
            required
            placeholder="050-000-0000"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </FormField>
        <FormField label="אימייל" required>
          <input
            className="text-input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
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
        <FormField label="סיסמה" required hint="לפחות 6 תווים">
          <input
            className="text-input"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        <FormField label="קוד הזמנה לקהילה" required>
          <input
            className="text-input"
            required
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
          />
        </FormField>
        <PrimaryButton type="submit" disabled={busy}>
          יצירת חשבון
        </PrimaryButton>
      </form>
      <p className="auth-bottom-copy">
        כבר יש חשבון? <Link to="/login">כניסה</Link>
      </p>
    </AuthLayout>
  )
}

export function RecoverPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      await sendPasswordReset(email)
      setSent(true)
    } catch (cause) {
      setError(describeError(cause))
    }
  }

  return (
    <AuthLayout
      eyebrow="איפוס גישה"
      title="נמצא את הדרך חזרה."
      description="נשלח הוראות לאיפוס הסיסמה לכתובת שהזנת."
    >
      {sent ? (
        <Feedback tone="success">
          אם הכתובת קיימת, נשלחו אליה הוראות לאיפוס הסיסמה.
        </Feedback>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {error && <Feedback tone="error">{error}</Feedback>}
          <FormField label="כתובת אימייל" required>
            <input
              className="text-input"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </FormField>
          <PrimaryButton type="submit">שליחת הוראות</PrimaryButton>
        </form>
      )}
      <p className="auth-bottom-copy">
        <Link to="/login">חזרה להתחברות</Link>
      </p>
    </AuthLayout>
  )
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    try {
      await changePassword(password)
      navigate('/dashboard')
    } catch (cause) {
      setError(describeError(cause))
    }
  }

  return (
    <AuthLayout
      eyebrow="איפוס גישה"
      title="בוחרים סיסמה חדשה."
      description="הסיסמה החדשה תשמש אותך מהכניסה הבאה."
    >
      <form className="form-stack" onSubmit={submit}>
        {error && <Feedback tone="error">{error}</Feedback>}
        <FormField label="סיסמה חדשה" required hint="לפחות 6 תווים">
          <input
            className="text-input"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        <PrimaryButton type="submit">שמירת הסיסמה</PrimaryButton>
      </form>
      <p className="auth-bottom-copy">
        <Link to="/recover">בקשת קישור חדש</Link>
      </p>
    </AuthLayout>
  )
}

function AuthLayout({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" to="/dashboard">
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <span className="brand-word">TRAMPIST</span>
        </Link>
        <div className="auth-aside-copy">
          <span className="taxi-stripe" />
          <p>
            יש מקום
            <br />
            לכולם בדרך.
          </p>
          <small>נסיעות ומשלוחים, בתוך הקהילה שלך.</small>
        </div>
        <span className="auth-aside-footer">
          THERE'S ROOM FOR EVERYONE ON THE WAY
        </span>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <span className="page-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
        </div>
      </section>
    </div>
  )
}
