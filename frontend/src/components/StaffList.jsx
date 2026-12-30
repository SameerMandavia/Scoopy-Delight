import { useEffect, useRef, useState } from 'react'
import { FaChevronLeft, FaChevronRight, FaSlidersH } from 'react-icons/fa'
import LoadError from '@/shared/ui/LoadError'
import ThemedSelect from './ThemedSelect'
import { AdminSkeleton } from '@/shared/ui/Skeleton'
import { SIZES } from '../hooks/useList'
import { useEffects } from '@/shared/context/EffectsContext'

/** The same quiet box wherever there is nothing to show. */
export function StaffEmpty({ title, children }) {
  return <div className="panel staff-empty" role="status"><p className="staff-empty-title">{title}</p>{children}</div>
}

/** Search box and filters. On phones the filters fold away behind a button. */
export function ListTools({ list, id, label, placeholder, children }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="tools">
      <div className="tools-wide">
        <label htmlFor={id} className="form-label fw-semibold">{label}</label>
        <input id={id} type="search" className="form-control" placeholder={placeholder} value={list.text} onChange={(e) => list.setText(e.target.value)} />
      </div>
      {children && <button type="button" className="btn btn-outline-scoop tools-toggle" aria-expanded={open} aria-controls={`${id}-more`} onClick={() => setOpen(!open)}><FaSlidersH aria-hidden="true" /> Filters{list.active > 0 && ` (${list.active})`}</button>}
      {children && <div id={`${id}-more`} className={`tools-more ${open ? 'is-open' : ''}`}>{children}</div>}
    </div>
  )
}

/** One filter with a list of choices; the first choice is "all" (''). */
export function PickFilter({ list, name, label, options }) {
  const id = `f-${name}`
  return (
    <div>
      <span id={`${id}-l`} className="form-label fw-semibold d-block">{label}</span>
      <ThemedSelect id={id} labelledBy={`${id}-l`} value={list.values[name]} options={options} onChange={(v) => list.change({ [name]: v })} />
    </div>
  )
}

/** Browsers report half-typed years (0002, 0020, …), so the address only changes when the date is complete. */
function DayInput({ list, name, label }) {
  const value = list.values[name]
  const [typed, setTyped] = useState(value)
  const [was, setWas] = useState(value)
  if (value !== was) { setWas(value); setTyped(value) }
  const type = (v) => { setTyped(v); if (!v || /^20\d\d/.test(v)) list.change({ [name]: v }) }
  return <div className="tools-day"><label htmlFor={`f-${name}`} className="form-label fw-semibold">{label}</label><input id={`f-${name}`} type="date" className="form-control" min="2000-01-01" max="2099-12-31" value={typed} onChange={(e) => type(e.target.value)} /></div>
}
export const DayFilters = ({ list }) => <><DayInput list={list} name="from" label="From" /><DayInput list={list} name="to" label="To" /></>

/** 1 … 4 5 6 … 20. A gap of one number shows that number. */
// eslint-disable-next-line react-refresh/only-export-components
export function numbers(page, pages) {
  const near = [1, page - 1, page, page + 1, pages].filter((n, i, all) => n >= 1 && n <= pages && all.indexOf(n) === i)
  return near.flatMap((n, i) => (!i || n - near[i - 1] === 1 ? [n] : n - near[i - 1] === 2 ? [n - 1, n] : [`gap${n}`, n]))
}

function Pager({ list, what, onMove }) {
  const { page, pages, size, total } = list
  const range = `Showing ${(page - 1) * size + 1}–${Math.min(page * size, total)} of ${total}`
  const [said, setSaid] = useState(range) // changes together with the rows, not before they are here
  if (!list.stale && said !== range) setSaid(range)
  const go = (n) => { if (n < 1 || n > pages) return; list.change({ page: n }); onMove() } // aria-disabled, so the keyboard does not lose its place
  return (
    <div className="pager">
      <p role="status">{said}</p>
      {pages > 1 && (
        <nav aria-label={`Pages of ${what}`}>
          <button type="button" className="page-btn" aria-disabled={page <= 1} onClick={() => go(page - 1)}><FaChevronLeft aria-hidden="true" /><span>Previous</span></button>
          {numbers(page, pages).map((n) => (typeof n === 'string' ? <span key={n} className="page-gap" aria-hidden="true">…</span>
            : <button key={n} type="button" className="page-btn page-n" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>{n}</button>))}
          <button type="button" className="page-btn" aria-disabled={page >= pages} onClick={() => go(page + 1)}><span>Next</span><FaChevronRight aria-hidden="true" /></button>
        </nav>
      )}
      <div className="pager-size">
        <span id="rows-l">Rows</span>
        <div role="group" aria-labelledby="rows-l" className="segments">{SIZES.map((n) => <button key={n} type="button" aria-pressed={n === size} onClick={() => list.change({ size: n === SIZES[0] ? '' : n })}>{n}</button>)}</div>
      </div>
    </div>
  )
}

/** The rows, or why there are none. While new rows load, the old ones stay and turn a little paler. */
export function ListBody({ list, what, none, children }) {
  const top = useRef(null)
  const { reduceMotion } = useEffects()
  const [moved, setMoved] = useState(0)
  useEffect(() => { // another page: start reading at its first row
    if (moved && top.current?.getBoundingClientRect().top < 0) top.current.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start' })
  }, [moved]) // eslint-disable-line react-hooks/exhaustive-deps
  if (list.error) return <LoadError error={list.error} onRetry={list.reload} />
  if (!list.ready) return <AdminSkeleton tab="list" />
  if (!list.total) {
    return list.filtered
      ? <StaffEmpty title={`No ${what} match.`}><button type="button" className="btn btn-outline-scoop" onClick={list.clear}>Clear filters</button></StaffEmpty>
      : <StaffEmpty title={`No ${what} yet.`}><p>{none}</p></StaffEmpty>
  }
  return (
    <div ref={top} className="list-top">
      <div className={`list-rows ${list.stale ? 'is-stale' : ''}`} aria-busy={list.stale}>{children}</div>
      <Pager list={list} what={what} onMove={() => setMoved((n) => n + 1)} />
    </div>
  )
}
