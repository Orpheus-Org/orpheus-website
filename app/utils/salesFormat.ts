/** How the sales workspace writes money and days. */
const pesos = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
})
export const mxn = (amount: number) => pesos.format(Math.round(amount))
/** A price range; a single figure when both ends are the same. */
export const rango = (min: number, max: number) =>
  min === max ? mxn(min) : `${mxn(min)} – ${mxn(max)}`

const short = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** `2026-11-05` → `5 nov`. The day is a calendar day, not an instant. */
export const shortDay = (day: string) => short.format(new Date(`${day}T12:00:00Z`))

/** Today's calendar day where the studio works. */
export const mexicoToday = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
