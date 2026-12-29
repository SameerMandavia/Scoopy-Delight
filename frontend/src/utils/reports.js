// Turns the rows of /admin/reports/details ({ day: 1 = Monday, hour, orders, total }) into what the Reports page draws.
const clock = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`
/** 19 -> "7 pm – 8 pm" */
export const hourSpan = (h) => `${clock(h)} – ${clock(h + 1)}`

const add = (rows) => rows.reduce((s, r) => ({ orders: s.orders + r.orders, total: s.total + r.total }), { orders: 0, total: 0 })

/** One bar for every hour between the first and the last one with an order. At least 8, so that one busy hour does not fill the chart. */
export function busyHours(busy) {
  let first = Math.min(...busy.map((b) => b.hour)), last = Math.max(...busy.map((b) => b.hour))
  while (last - first < 7) { if (last < 23) last++; if (last - first < 7 && first > 0) first-- }
  return Array.from({ length: last - first + 1 }, (_, i) => {
    const hour = first + i
    return { hour, from: hour, label: clock(hour), name: hourSpan(hour), ...add(busy.filter((b) => b.hour === hour)) }
  })
}

export const busyDays = (busy) => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  .map((name, i) => ({ name, ...add(busy.filter((b) => b.day === i + 1)) }))

export const share = (part, all) => `${all ? Math.round((part / all) * 100) : 0}%`
