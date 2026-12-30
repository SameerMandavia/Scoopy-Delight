import { api } from './api'
import defaults from '../data/seasonDefaults.json'
import { SEASON_IDS } from '../data/seasons'

const KEY = 'scoopy-delight:theme-config:v1'
export const EVENT = 'sd:theme-config'

export const defaultConfig = () => ({ mode: 'auto', manual: 'classic', fallback: defaults.fallback, schedule: defaults.schedule.map((r) => ({ ...r })) })

const isSeason = (s) => SEASON_IDS.includes(s)

/** Stored config, merged over the defaults and sanitised (anything unknown is dropped). */
export function getConfig() {
  const d = defaultConfig()
  try {
    const c = JSON.parse(localStorage.getItem(KEY))
    if (!c || typeof c !== 'object') return d
    return {
      mode: c.mode === 'manual' ? 'manual' : 'auto',
      manual: isSeason(c.manual) ? c.manual : d.manual,
      fallback: isSeason(c.fallback) ? c.fallback : d.fallback,
      schedule: Array.isArray(c.schedule) ? c.schedule.filter((r) => r && isSeason(r.season) && parse(r.start) && parse(r.end)).map((r) => ({ season: r.season, start: r.start, end: r.end })) : d.schedule,
    }
  } catch { return d }
}

export function saveConfig(config) {
  try { localStorage.setItem(KEY, JSON.stringify(config)) } catch { /* ignore */ }
  try { window.dispatchEvent(new CustomEvent(EVENT)) } catch { /* ignore */ }
}
export function resetConfig() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
  try { window.dispatchEvent(new CustomEvent(EVENT)) } catch { /* ignore */ }
}

/** Copies the server's theme into this browser, so the next visit paints it at once. No server theme = the default calendar. */
export async function syncConfig() {
  let remote
  try { remote = await api('/theme') } catch { return } // offline: keep the last known theme
  let stored = null
  try { stored = localStorage.getItem(KEY) } catch { /* ignore */ }
  if (!remote) { if (stored !== null) resetConfig() } else if (stored !== JSON.stringify(remote)) saveConfig(remote)
}
/** Admin only. Saved on the server first, so a failure changes nothing. */
export async function publishConfig(config) {
  await api('/admin/theme', { method: 'PUT', body: config })
  saveConfig(config)
}
export async function unpublishConfig() {
  await api('/admin/theme', { method: 'DELETE' })
  resetConfig()
}

const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] // leap year, so 02-29 is allowed
/** "MM-DD" -> day of the year (1..366), or null when it is not a real date. */
export function parse(s) {
  const m = /^(\d{2})-(\d{2})$/.exec(String(s).trim())
  if (!m) return null
  const mo = +m[1]; const d = +m[2]
  if (mo < 1 || mo > 12 || d < 1 || d > DAYS[mo - 1]) return null
  return DAYS.slice(0, mo - 1).reduce((a, b) => a + b, 0) + d
}
const dayOf = (date) => parse(`${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`)
const covers = (r, n) => { const a = parse(r.start); const b = parse(r.end); return a <= b ? n >= a && n <= b : n >= a || n <= b }

/** Which theme is live on `date`, according to `config`. */
export function resolveSeason(config = getConfig(), date = new Date()) {
  if (config.mode === 'manual') return config.manual
  const n = dayOf(date)
  const hit = config.schedule.find((r) => covers(r, n))
  return hit ? hit.season : config.fallback
}

/** Row-by-row errors for the schedule editor: [{ start?, end?, row? }] (empty object = fine). Windows may wrap over New Year. */
export function validateSchedule(rows) {
  const errs = rows.map(() => ({}))
  rows.forEach((r, i) => {
    if (parse(r.start) == null) errs[i].start = 'Use MM-DD, for example 10-30.'
    if (parse(r.end) == null) errs[i].end = 'Use MM-DD, for example 11-12.'
  })
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (errs[i].start || errs[i].end || errs[j].start || errs[j].end) continue
      let clash = false
      for (let n = 1; n <= 366 && !clash; n++) if (covers(rows[i], n) && covers(rows[j], n)) clash = true
      if (clash) { errs[j].row = `Overlaps row ${i + 1}. Change the dates so each day has one theme.` }
    }
  }
  return errs
}
export const hasErrors = (errs) => errs.some((e) => e.start || e.end || e.row)
