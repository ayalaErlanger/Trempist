import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDemo } from '@/app/context'
import { demoAccounts } from '@/services/demoStore'
import { isIsraeliMobile } from '@/lib/validation'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { Feedback, FormField, PrimaryButton } from '@/components/ui/PageBits'

export function LoginPage() {
  const { login } = useDemo()
  const [email, setEmail] = useState('ayala@trampist.demo')
  const [password, setPassword] = useState('demo123')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!(await login(email, password))) {
      setError(
        isSupabaseConfigured
          ? 'כתובת האימייל או הסיסמה אינן נכונות.'
          : 'כתובת האימייל או הסיסמה אינן נכונות. אפשר לבחור חשבון הדגמה מהרשימה.',
      )
      return
    }
    navigate('/dashboard')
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
          <span className="muted-copy">
            {isSupabaseConfigured ? 'התחברות לשרת' : 'התחברות במצב הדגמה'}
          </span>
          <Link to="/recover">שכחת סיסמה?</Link>
        </div>
        <PrimaryButton type="submit">
          כניסה לחשבון <span aria-hidden="true">←</span>
        </PrimaryButton>
      </form>
      {!isSupabaseConfigured && (
        <div className="demo-login-list">
          <strong>כניסה מהירה לחשבון דמו</strong>
          <span>
            הסיסמה לכל החשבונות: <bdi>demo123</bdi>
          </span>
          <div>
            {demoAccounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email)
                  setPassword('demo123')
                  setError('')
                }}
              >
                {account.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <p className="auth-bottom-copy">
        עוד לא הצטרפת? <Link to="/register">יצירת חשבון</Link>
      </p>
      {isSupabaseConfigured && (
        <p className="auth-bottom-copy">
          <Link to="/admin/setup">הגדרת מנהל מערכת</Link>
        </p>
      )}
      <small className="demo-disclaimer">
        {isSupabaseConfigured
          ? 'החיבור מאומת באמצעות Supabase.'
          : 'אימות מקומי לצורכי הדגמה בלבד. לא מדובר באימות מאובטח.'}
      </small>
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
  const { register } = useDemo()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('CENTER24')
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 6)
      return setError('הסיסמה צריכה להכיל לפחות 6 תווים.')
    if (!isIsraeliMobile(phone))
      return setError('יש להזין מספר טלפון ישראלי תקין.')
    if (!(await register({ name, email, phone, city, password, inviteCode }))) {
      return setError('האימייל כבר קיים או שקוד ההזמנה אינו תקין.')
    }
    setError('')
    setComplete(true)
  }

  if (complete)
    return (
      <AuthLayout
        eyebrow="עוד צעד אחד"
        title="נרשמת בהצלחה."
        description={
          isSupabaseConfigured ? 'החשבון נוצר בשרת.' : 'החשבון נוצר במצב הדגמה.'
        }
      >
        <div className="confirmation-box">
          <span className="confirmation-mark">✓</span>
          <h2>בקשת ההצטרפות נשלחה</h2>
          <p>
            {isSupabaseConfigured
              ? 'נדרש אימות אימייל ואישור מנהל/ת הקהילה.'
              : 'נדרש אימות אימייל ואישור מנהל/ת הקהילה. במצב הדגמה, מנהל/ת הקהילה יכול/ה לאשר אותה ממסך ניהול הקהילה.'}
          </p>
          <Link className="action-button action-primary" to="/communities">
            למעבר לקהילות
          </Link>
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
        <PrimaryButton type="submit">יצירת חשבון</PrimaryButton>
      </form>
      <p className="auth-bottom-copy">
        כבר יש חשבון? <Link to="/login">כניסה</Link>
      </p>
      <small className="demo-disclaimer">
        {isSupabaseConfigured
          ? 'פרטי החשבון נשמרים בשרת Supabase.'
          : 'הרשמה מקומית להדגמה בלבד. פרטי החשבון נשמרים בדפדפן הזה בלבד.'}
      </small>
    </AuthLayout>
  )
}

export function RecoverPage() {
  const { recover } = useDemo()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  return (
    <AuthLayout
      eyebrow="איפוס גישה"
      title="נמצא את הדרך חזרה."
      description="נשלח הוראות לאיפוס הסיסמה לכתובת שהזנת."
    >
      {sent ? (
        <Feedback tone="success">
          {isSupabaseConfigured
            ? 'אם הכתובת קיימת, נשלחו אליה הוראות.'
            : 'אם הכתובת קיימת, נשלחו אליה הוראות. במצב הדגמה לא נשלח אימייל בפועל.'}
        </Feedback>
      ) : (
        <form
          className="form-stack"
          onSubmit={async (event) => {
            event.preventDefault()
            if (!(await recover(email))) {
              setError('שליחת הוראות האיפוס נכשלה.')
              return
            }
            setError('')
            setSent(true)
          }}
        >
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
