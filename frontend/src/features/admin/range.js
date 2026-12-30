// The date ranges of the staff pages with numbers (Overview and Reports).
export const RANGES = [['today', 'Today'], ['7', '7 days'], ['30', '30 days'], ['all', 'All']]
export const DAY = 86400000
export const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }
/** The first moment of a range, or 0 for "All". */
export const rangeStart = (range) => (range === 'all' ? 0 : startOfToday() + DAY - (range === 'today' ? DAY : Number(range) * DAY))
export const zone = encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone)
