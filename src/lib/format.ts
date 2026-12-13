export function formatDate(date: string) {
  return new Intl.DateTimeFormat('he-IL', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  }).format(new Date(`${date}T12:00:00`))
}

export function formatMoney(value: number | null) {
  return value === null
    ? 'ללא תשלום'
    : new Intl.NumberFormat('he-IL', {
        style: 'currency',
        currency: 'ILS',
        maximumFractionDigits: 0,
      }).format(value)
}
