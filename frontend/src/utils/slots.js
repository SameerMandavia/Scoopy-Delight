// Delivery times are shown in the shop's time zone, wherever the browser is.
const ZONE = 'Asia/Kolkata'
const day = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: ZONE }) // 2026-12-28
const hour = (ms, locale) => new Date(ms).toLocaleTimeString(locale, { timeZone: ZONE, hour: 'numeric', hour12: true }).toLowerCase()

/** 5 pm – 6 pm (every slot is one hour) */
export const slotTime = (start, locale = 'en-IN') => `${hour(start, locale)} – ${hour(new Date(start).getTime() + 3600000, locale)}`

/** 28 Dec, 5 pm – 6 pm */
export const slotLabel = (start, locale = 'en-IN') => `${new Date(start).toLocaleDateString(locale, { timeZone: ZONE, day: 'numeric', month: 'short' })}, ${slotTime(start, locale)}`

/** Wed, 30 Dec, 11:00 am */
export const whenOpen = (at, locale = 'en-IN') => new Date(at).toLocaleString(locale, { timeZone: ZONE, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })

/** A moment on the shop's clock, as a datetime-local input needs it: 2026-12-30T11:00 */
export const shopTime = (at) => `${day(at)}T${new Date(at).toLocaleTimeString('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' })}`
/** Tomorrow at opening time; `hoursOn` gives the hours of a weekday (0 = Sunday), or null. */
export function tomorrowAt(hoursOn, now = Date.now()) {
  const date = day(now + 86400000)
  return `${date}T${hoursOn(new Date(`${date}T12:00:00Z`).getUTCDay())?.open ?? '11:00'}`
}

/** Server slots -> { today: [...], tomorrow: [...] } */
export const byDay = (slots, now = Date.now()) => ({
  today: slots.filter((s) => day(s.start) === day(now)),
  tomorrow: slots.filter((s) => day(s.start) !== day(now)),
})
