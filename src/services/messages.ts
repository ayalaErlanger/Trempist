/** Hebrew text for errors raised by the database functions and Supabase Auth. */
const errorTexts: [string, string][] = [
  ['Invalid login credentials', 'כתובת האימייל או הסיסמה אינן נכונות.'],
  ['Email not confirmed', 'צריך לאשר את כתובת האימייל לפני הכניסה.'],
  ['User already registered', 'כתובת האימייל כבר רשומה.'],
  ['rate limit', 'נשלחו יותר מדי בקשות. יש לנסות שוב מאוחר יותר.'],
  ['For security purposes', 'יש להמתין מעט לפני ניסיון נוסף.'],
  [
    'New password should be different',
    'הסיסמה החדשה צריכה להיות שונה מהקודמת.',
  ],
  ['Password should', 'הסיסמה חלשה מדי. יש לבחור סיסמה חזקה יותר.'],
  ['Auth session missing', 'הקישור פג תוקף. יש לבקש קישור חדש.'],
  [
    'Invitation code is invalid or inactive',
    'קוד ההזמנה לא נמצא או שהקהילה אינה פעילה.',
  ],
  ['A valid invitation code is required', 'יש להזין קוד הזמנה תקין.'],
  [
    'A membership request already exists',
    'כבר קיימת בקשה או חברות בקהילה הזאת.',
  ],
  [
    'Users cannot approve their own membership',
    'אי אפשר לאשר את הבקשה של עצמך.',
  ],
  ['cannot remove themselves', 'אי אפשר להסיר את עצמך מהקהילה.'],
  ['communities_invitation_code_lower_key', 'קוד ההזמנה כבר נמצא בשימוש.'],
  ['communities_invitation_code_check', 'קוד ההזמנה קצר מדי.'],
  ['Ride date and time must be in the future', 'מועד הנסיעה כבר עבר.'],
  ['already departed', 'הנסיעה כבר יצאה לדרך.'],
  [
    'cannot be completed before its scheduled time',
    'אפשר לסיים נסיעה רק אחרי מועד היציאה.',
  ],
  ['Parcel request cannot be cancelled', 'כבר אי אפשר לבטל את בקשת המשלוח.'],
  ['An active request already exists', 'כבר שלחת בקשה לנסיעה הזאת.'],
  [
    'No seat is currently reserved',
    'המקום כבר אינו שמור עבורך. נעדכן כשיתפנה מקום נוסף.',
  ],
  ['no longer pending', 'הבקשה כבר טופלה.'],
  ['Parcel dates are invalid', 'תאריכי המשלוח אינם תקינים.'],
  ['Parcel pickup date has passed', 'מועד האיסוף כבר עבר.'],
  ['no longer accepting offers', 'הבקשה אינה פתוחה להצעות חדשות.'],
  ['An active delivery offer already exists', 'כבר שלחת הצעה לבקשה הזאת.'],
  ['delivery_offers_one_active_per_provider', 'כבר שלחת הצעה לבקשה הזאת.'],
  [
    'Approved community membership required',
    'הפעולה זמינה רק לחברי קהילה שאושרו.',
  ],
  ['administrator privileges required', 'אין לך הרשאה לבצע את הפעולה.'],
  ['Profile not found', 'לא נמצא פרופיל לחשבון הזה. יש לפנות למנהל/ת המערכת.'],
  ['Failed to fetch', 'אין חיבור לשרת. יש לבדוק את החיבור לאינטרנט.'],
  [
    'schema cache',
    'מסד הנתונים עדיין לא הוגדר. יש להריץ את קובצי המיגרציה ב־Supabase.',
  ],
]

export function describeError(error: unknown): string {
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String(error.message)
      : String(error)
  const known = errorTexts.find(([fragment]) => message.includes(fragment))
  if (known) return known[1]
  console.error('[TRAMPIST]', error)
  return 'הפעולה לא הושלמה. יש לנסות שוב.'
}

/** Hebrew text for the notification types the database creates. */
export const notificationTexts: Record<string, [string, string]> = {
  community_membership_requested: [
    'בקשת הצטרפות חדשה לקהילה',
    'התקבלה בקשת הצטרפות לקהילה שבניהולך.',
  ],
  community_membership_approved: ['הצטרפת לקהילה', 'בקשת ההצטרפות שלך אושרה.'],
  community_membership_rejected: [
    'בקשת ההצטרפות לקהילה נדחתה',
    'מנהל/ת הקהילה לא אישר/ה את הבקשה.',
  ],
  community_membership_removed: [
    'החברות בקהילה הסתיימה',
    'החברות שלך הופסקה על ידי מנהל/ת הקהילה.',
  ],
  ride_waitlist_seat_available: [
    'התפנה מקום בנסיעה',
    'המקום שמור עבורך ל־15 דקות. אפשר לאשר הצטרפות.',
  ],
  ride_waitlist_seat_expired: [
    'המקום ששמרנו בנסיעה שוחרר',
    'המקום לא אושר בזמן ועבר הלאה.',
  ],
  ride_waitlist_joined: [
    'נוספת לרשימת ההמתנה לנסיעה',
    'נעדכן אותך אם יתפנה מקום.',
  ],
  ride_waitlist_confirmed: [
    'אושר מקום בנסיעה שלך',
    'נוסע/ת מרשימת ההמתנה הצטרף/ה לנסיעה.',
  ],
  ride_passenger_joined: [
    'הצטרפות חדשה לנסיעה שלך',
    'נוסע/ת הצטרף/ה ללא צורך באישור.',
  ],
  ride_join_requested: [
    'בקשת הצטרפות לנסיעה',
    'נוסע/ת מבקש/ת להצטרף לנסיעה שלך.',
  ],
  ride_request_approved: ['בקשת הנסיעה אושרה', 'המקום שלך בנסיעה נשמר.'],
  ride_request_rejected: [
    'בקשת הנסיעה נדחתה',
    'הנהג/ת לא אישר/ה את הבקשה הפעם.',
  ],
  ride_cancelled: ['נסיעה בוטלה', 'הנהג/ת ביטל/ה את הנסיעה.'],
  ride_completed: ['נסיעה הסתיימה', 'הנסיעה הסתיימה והבקשה שלך נסגרה.'],
  parcel_delivery_offer_received: [
    'הצעת משלוח חדשה',
    'התקבלה הצעה להעביר את החבילה שלך.',
  ],
  parcel_offer_closed: ['ההצעה נסגרה', 'נבחרה הצעה אחרת לחבילה.'],
  parcel_offer_accepted: [
    'הצעת המשלוח התקבלה',
    'אפשר לתאם איסוף ולסמן כשהחבילה נאספה.',
  ],
  parcel_offer_rejected: [
    'הצעת המשלוח נדחתה',
    'המבקש/ת בחר/ה שלא להתקדם עם ההצעה.',
  ],
  parcel_offer_cancelled: [
    'הצעת הובלה בוטלה',
    'אחד השליחים ביטל את ההצעה שלו.',
  ],
  parcel_request_cancelled: ['בקשת משלוח בוטלה', 'המבקש/ת ביטל/ה את הבקשה.'],
  parcel_collected: ['החבילה נאספה', 'השליח/ה עדכן/ה שהחבילה נאספה.'],
  parcel_delivered: ['החבילה נמסרה', 'המשלוח הושלם בהצלחה.'],
}
