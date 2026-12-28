import fs from 'node:fs'
import { adminToken, call } from './client.js'

/** Every run starts with full shelves, the calendar theme and an empty log. */
export default async function setup() {
  fs.rmSync('results/theme.lock', { recursive: true, force: true }); fs.rmSync('results/api-log.jsonl', { force: true })
  const token = await adminToken()
  for (const f of (await call('GET', '/api/flavours')).json.items) await call('PATCH', `/api/admin/flavours/${f.id}`, { token, body: { stock: 500, soldOut: false } })
  await call('DELETE', '/api/admin/theme', { token })
}
