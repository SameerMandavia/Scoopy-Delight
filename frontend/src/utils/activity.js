const KEY = 'scoopy-delight:activity:v1'
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : [] } catch { return [] } }

/** Admin activity log (newest first, last 100). */
export const logActivity = (actor, text) => {
  try { localStorage.setItem(KEY, JSON.stringify([{ at: Date.now(), actor, text }, ...read()].slice(0, 100))) } catch { /* ignore */ }
}
export const listActivity = read
export const clearActivity = () => { try { localStorage.removeItem(KEY) } catch { /* ignore */ } }
