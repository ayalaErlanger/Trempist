export function localDateValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function isIsraeliMobile(phone: string) {
  return /^05\d{8}$/.test(phone.replace(/[\s-]/g, ''))
}

export const PASSWORD_HINT =
  'לפחות 8 תווים, אות גדולה, אות קטנה, ספרה ותו מיוחד.'

export function isStrongPassword(password: string) {
  return (
    password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  )
}
