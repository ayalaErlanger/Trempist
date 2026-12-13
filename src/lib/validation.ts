export function localDateValue() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function isIsraeliMobile(phone: string) {
  return /^05\d{8}$/.test(phone.replace(/[\s-]/g, ''))
}
