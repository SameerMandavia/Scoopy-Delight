// Delivery times are shown in the shop's time zone, wherever the browser is.
const ZONE = 'Asia/Kolkata'
const day = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: ZONE }) // 2026-12-28
const hour = (ms, locale) => new Date(ms).toLocaleTimeString(locale, { timeZone: ZONE, hour: 'numeric', hour12: true }).toLowerCase()

/** 5 pm – 6 pm (every slot is one hour) */
export const slotTime = (start, locale = 'en-IN') => `${hour(start, locale)} – ${hour(new Date(start).getTime() + 3600000, locale)}`

/** 28 Dec, 5 pm – 6 pm */
export const slotLabel = (start, locale = 'en-IN') => `${new Date(start).toLocaleDateString(locale, { timeZone: ZONE, day: 'numeric', month: 'short' })}, ${slotTime(start, locale)}`

/** Server slots -> { today: [...], tomorrow: [...] } */
export const byDay = (slots, now = Date.now()) => ({
  today: slots.filter((s) => day(s.start) === day(now)),
  tomorrow: slots.filter((s) => day(s.start) !== day(now)),
})
