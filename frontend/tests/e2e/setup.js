import fs from 'node:fs'
import { adminToken, call } from './client.js'

/** Every run starts with full shelves, a shop that is open all day, the calendar theme and an empty log. */
export default async function setup() {
  fs.rmSync('results/theme.lock', { recursive: true, force: true }); fs.rmSync('results/api-log.jsonl', { force: true })
  const token = await adminToken()
  for (const f of (await call('GET', '/api/flavours')).json.items) await call('PATCH', `/api/admin/flavours/${f.id}`, { token, body: { stock: 500, soldOut: false } })
  await call('DELETE', '/api/admin/theme', { token }); await call('DELETE', '/api/admin/shop/closed', { token })
  const shop = (await call('GET', '/api/shop')).json, day = { open: '00:00', close: '23:59' }
  await call('PUT', '/api/admin/shop', { token, body: { ...shop, hours: { weekday: day, saturday: day, sunday: day } } })
}
