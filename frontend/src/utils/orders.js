const KEY = 'scoopy-delight:orders:v1'

/** Demo-speed delivery timeline (seconds after the order is placed). */
export const STAGES = [
  { id: 'placed', label: 'Order placed', text: 'We have your order.', at: 0, emoji: '🧾' },
  { id: 'preparing', label: 'Scooping', text: 'Our team is scooping and packing your order.', at: 12, emoji: '🍨' },
  { id: 'out', label: 'On the way', text: 'Your rider is heading to you.', at: 35, emoji: '🛵' },
  { id: 'delivered', label: 'Delivered', text: 'Enjoy your scoops!', at: 70, emoji: '🎉' },
]

const readAll = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export const saveOrder = (order) => {
  try {
    localStorage.setItem(KEY, JSON.stringify([order, ...readAll().filter((o) => o.id !== order.id)].slice(0, 300)))
  } catch { /* storage full or blocked: tracking just won't persist */ }
}

/** Effective status id of an order: placed | preparing | out | delivered | cancelled. */
export const statusId = (order) => (order.status === 'cancelled' ? 'cancelled' : STAGES[stageAt(order).idx].id)

export const listOrders = () => readAll()
export const updateOrder = (id, patch) => {
  try { localStorage.setItem(KEY, JSON.stringify(readAll().map((o) => (o.id === id ? { ...o, ...patch } : o)))) } catch { /* ignore */ }
}
export const removeOrders = (pred) => {
  try { localStorage.setItem(KEY, JSON.stringify(readAll().filter((o) => !pred(o)))) } catch { /* ignore */ }
}
export const saveMany = (orders) => {
  try { localStorage.setItem(KEY, JSON.stringify([...orders, ...readAll()].slice(0, 300))) } catch { /* ignore */ }
}

export const getOrder = (id) => readAll().find((o) => o.id === String(id).trim().toUpperCase()) ?? null

/** Index of the current stage and 0..1 progress through the whole journey. */
export const stageAt = (order, now = Date.now()) => {
  if (order.status === 'cancelled') return { idx: 0, progress: 0, secs: 0, done: true, cancelled: true }
  const forced = STAGES.findIndex((s) => s.id === order.status)
  if (forced >= 0) return { idx: forced, progress: STAGES[forced].at / STAGES[STAGES.length - 1].at, secs: STAGES[forced].at, done: forced === STAGES.length - 1 }
  const secs = Math.max(0, (now - order.placedAt) / 1000)
  let idx = 0
  STAGES.forEach((s, i) => { if (secs >= s.at) idx = i })
  const last = STAGES[STAGES.length - 1].at
  return { idx, progress: Math.min(1, secs / last), secs, done: idx === STAGES.length - 1 }
}
