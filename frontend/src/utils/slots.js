// Delivery times are shown in the shop's time zone, wherever the browser is.
const ZONE = 'Asia/Kolkata'
const day = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: ZONE }) // 2026-12-28
const hour = (ms) => new Date(ms).toLocaleTimeString('en-IN', { timeZone: ZONE, hour: 'numeric', hour12: true }).toLowerCase()

/** 5 pm – 6 pm (every slot is one hour) */
export const slotTime = (start) => `${hour(start)} – ${hour(new Date(start).getTime() + 3600000)}`

/** 28 Dec, 5 pm – 6 pm */
export const slotLabel = (start) => `${new Date(start).toLocaleDateString('en-IN', { timeZone: ZONE, day: 'numeric', month: 'short' })}, ${slotTime(start)}`

/** Server slots -> { today: [...], tomorrow: [...] } */
export const byDay = (slots, now = Date.now()) => ({
  today: slots.filter((s) => day(s.start) === day(now)),
  tomorrow: slots.filter((s) => day(s.start) !== day(now)),
})
