import { Link } from 'react-router-dom'
import { Button, Card, PageContainer } from '@/components/ui'

interface PlaceholderPageProps {
  route: string
}

export function PlaceholderPage({ route }: PlaceholderPageProps) {
  const isHome = route === '/'

  if (!isHome) {
    return (
      <PageContainer className="placeholder-page">
        <span className="eyebrow">בונים את הדרך, צעד אחר צעד</span>
        <h1>העמוד הזה בדרך</h1>
        <p>
          כרגע אנחנו מכינים את התשתית למסע משותף. נחזור לכאן כשהדרך תהיה מוכנה.
        </p>
        <Link to="/">
          <Button>חזרה לעמוד הראשי</Button>
        </Link>
      </PageContainer>
    )
  }

  return (
    <PageContainer className="home-page">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" />
            קהילה בתנועה
          </span>
          <h1 id="hero-title">
            הדרך שלך
            <br />
            <span>לא חייבת</span>
            <br />
            להיות לבד.
          </h1>
          <p className="hero-description">
            יש מקום בדרך לכולם. מחברים בין אנשים, מסלולים ורגעים קטנים של
            אכפתיות — כדי להגיע רחוק יותר, יחד.
          </p>
          <div className="hero-actions">
            <Link to="/register">
              <Button size="large">
                יוצאים לדרך <span aria-hidden="true">←</span>
              </Button>
            </Link>
            <Link className="text-link" to="/rides">
              לגלות את הדרך <span aria-hidden="true">↙</span>
            </Link>
          </div>
          <div className="hero-note">
            <span className="note-line" />
            <span>מסע טוב מתחיל בחיבור אחד.</span>
          </div>
        </div>

        <div className="journey-scene" aria-label="איור מופשט של מסלול מחבר">
          <div className="scene-orbit orbit-outer" />
          <div className="scene-orbit orbit-inner" />
          <div className="scene-sun" />
          <svg
            className="route-art"
            viewBox="0 0 560 560"
            fill="none"
            aria-hidden="true"
          >
            <path
              className="route-shadow"
              d="M80 417c45-4 38-79 84-94 45-16 66 44 112 27 46-18 25-97 81-113 55-16 68 45 118 26"
            />
            <path
              className="route-dash"
              d="M80 417c45-4 38-79 84-94 45-16 66 44 112 27 46-18 25-97 81-113 55-16 68 45 118 26"
            />
            <circle className="route-node node-start" cx="80" cy="417" r="9" />
            <circle className="route-node node-end" cx="475" cy="263" r="9" />
          </svg>
          <div className="scene-label label-start">
            <span className="label-dot" />
            <span>מכאן מתחילים</span>
          </div>
          <Card className="journey-card">
            <div className="journey-card-top">
              <span className="card-kicker">לאן שהדרך לוקחת</span>
              <span className="card-arrow" aria-hidden="true">
                ↗
              </span>
            </div>
            <span className="card-destination">למקומות רחוקים,</span>
            <strong>בקצב של אנשים.</strong>
            <div className="card-route" aria-hidden="true">
              <span />
              <i />
              <span />
            </div>
            <div className="card-caption">
              <span>מסלול אחד</span>
              <span>הרבה חיבורים</span>
            </div>
          </Card>
          <div className="scene-coordinate">32°05′N &nbsp; 34°46′E</div>
          <div className="scene-stamp" aria-hidden="true">
            <span>נוסעים</span>
            <span>ביחד</span>
            <span className="stamp-star">✳</span>
          </div>
        </div>

        <div className="hero-index" aria-hidden="true">
          <span>01</span>
          <span />
          <span>דרך חדשה</span>
        </div>
      </section>

      <section className="manifesto-strip" aria-label="הדרך שלנו">
        <span>אנשים לפני הכול</span>
        <span className="strip-marker" aria-hidden="true">
          ✳
        </span>
        <span>פחות דרך לבד</span>
        <span className="strip-marker" aria-hidden="true">
          ✳
        </span>
        <span>יותר מקום לכולם</span>
      </section>
    </PageContainer>
  )
}
