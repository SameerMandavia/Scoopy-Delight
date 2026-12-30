import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import useApi from '@/shared/hooks/useApi'

export const SIZES = [10, 20, 50]
const isDay = (v) => /^20\d\d-\d\d-\d\d$/.test(v)
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone

/**
 * The search, filters and page of a staff list. The page address holds everything (?q=…&page=2&size=50 and the filters),
 * so reload and Back work.
 * filters: { status: ['placed', …], actor: null, from: 'day', to: 'day' }: allowed values, anything, or a date.
 */
function useListAddress(filters) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [text, setText] = useState(q) // what is in the search box now
  const sent = useRef(q)

  const change = useCallback((next, options) => setParams((now) => {
    const p = new URLSearchParams(now)
    if (!('page' in next)) p.delete('page') // a new search starts at the first page
    for (const [k, v] of Object.entries(next)) if (v === '' || (k === 'page' && v === 1)) p.delete(k); else p.set(k, v)
    return p
  }, options), [setParams])

  useEffect(() => { if (q !== sent.current) { sent.current = q; setText(q) } }, [q]) // Back, or a link
  useEffect(() => { // ask the server only when typing pauses
    const next = text.trim()
    if (next === sent.current) return undefined
    const timer = setTimeout(() => { sent.current = next; change({ q: next }, { replace: true }) }, 300)
    return () => clearTimeout(timer)
  }, [text, change])

  const values = Object.fromEntries(Object.entries(filters).map(([k, allowed]) => {
    const v = params.get(k) ?? ''
    return [k, allowed === null || (allowed === 'day' ? isDay(v) : allowed.includes(v)) ? v : '']
  }))
  const size = SIZES.find((n) => `${n}` === params.get('size')) ?? SIZES[0]
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)
  const active = Object.values(values).filter(Boolean).length
  const clear = () => { sent.current = ''; setText(''); change(Object.fromEntries(['q', ...Object.keys(filters)].map((k) => [k, '']))) }
  return { q, text, setText, values, change, page, size, active, filtered: !!q || active > 0, clear }
}

/** A list from the server, one page at a time. The old rows stay until the new ones are here. */
export default function useList(path, { filters = {}, every } = {}) {
  const address = useListAddress(filters)
  const { q, values, change, page, size } = address
  const search = new URLSearchParams()
  if (q) search.set('q', q)
  for (const [k, v] of Object.entries(values)) if (v) search.set(k, Array.isArray(filters[k]) ? v.toUpperCase() : v)
  if (values.from || values.to) search.set('zone', zone)
  const query = search.toString()

  const { data, error, stale, reload } = useApi(`${path}?${query}&page=${page - 1}&size=${size}`, { every, keep: true })
  const total = data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / size))
  useEffect(() => { if (data && !stale && page > pages) change({ page: pages }, { replace: true }) }, [data, stale, page, pages, change])

  return { ...address, page: Math.min(page, pages), pages, total, items: data?.items ?? [], ready: !!data, error, stale, reload, query }
}

/** The same for rows that are already in the browser. `pick(q, values)` returns the ones that match. */
export function useLocalList(pick, filters) {
  const address = useListAddress(filters)
  const all = pick(address.q.trim().toLowerCase(), address.values), { size } = address
  const pages = Math.max(1, Math.ceil(all.length / size)), page = Math.min(address.page, pages)
  return { ...address, page, pages, total: all.length, items: all.slice((page - 1) * size, page * size), ready: true, stale: false }
}
