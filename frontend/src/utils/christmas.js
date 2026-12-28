/** Days left until Christmas (0 = today), or null when it is too far away to count, for example right after it. */
export function daysToChristmas(now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const next = (year) => Math.round((new Date(year, 11, 25) - today) / 86400000)
  const days = next(now.getFullYear()) >= 0 ? next(now.getFullYear()) : next(now.getFullYear() + 1)
  return days <= 60 ? days : null
}
