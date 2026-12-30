import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Modal } from 'react-bootstrap'
import { FaSearch, FaHistory } from 'react-icons/fa'
import SafeImage from '@/shared/ui/SafeImage'
import { FLAVOURS } from '@/shared/data/flavours'
import { matches } from '../utils/search'
import { formatINR } from '@/shared/utils/pricing'
import { useUI } from '@/shared/context/UIContext'
import { useT } from '@/shared/context/LanguageContext'

const KEY = 'scoopy-delight:recent-searches'
const readRecent = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.slice(0, 5) : [] } catch { return [] } }

/** Global search: live flavour results, recent searches, arrow-key navigation. Opens from the navbar, "/" or Ctrl/Cmd+K. */
export default function SearchModal() {
  const { searchOpen, closeSearch, openSearch } = useUI()
  const { t, tr } = useT()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [recent, setRecent] = useState(readRecent)
  const input = useRef(null)

  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [openSearch])

  const query = q.trim().toLowerCase()
  const results = useMemo(() => (query
    ? FLAVOURS.filter((f) => matches(f, query)).slice(0, 6)
    : []), [query])
  const rows = query ? [...results.map((f) => ({ type: 'flavour', f })), { type: 'all' }] : recent.map((r) => ({ type: 'recent', r }))

  const remember = (term) => {
    const next = [term, ...recent.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 5)
    setRecent(next); try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }
  const go = (row) => {
    if (!row) return
    if (row.type === 'flavour') { remember(tr(row.f.name)); navigate(`/menu/${row.f.id}`) }
    else if (row.type === 'all') { remember(q.trim()); navigate(`/menu?q=${encodeURIComponent(q.trim())}`) }
    else navigate(`/menu?q=${encodeURIComponent(row.r)}`)
    closeSearch()
  }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(rows.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); go(rows[active]) }
  }
  const clearRecent = () => { setRecent([]); try { localStorage.removeItem(KEY) } catch { /* ignore */ } }

  return (
    <Modal show={searchOpen} onHide={closeSearch} onEntered={() => input.current?.focus()} onExited={() => { setQ(''); setActive(0) }} aria-labelledby="search-title" dialogClassName="search-dialog">
      <Modal.Header closeButton closeLabel={t('nav.close', 'Close')}><Modal.Title as="h2" id="search-title" className="h5">{t('search.title', 'Search flavours')}</Modal.Title></Modal.Header>
      <Modal.Body>
        <div className="position-relative mb-3">
          <FaSearch aria-hidden="true" className="position-absolute text-soft" style={{ left: 16, top: '50%', transform: 'translateY(-50%)' }} />
          <input ref={input} type="search" role="combobox" aria-expanded={rows.length > 0} aria-controls="search-list" aria-autocomplete="list" aria-label={t('search.title', 'Search flavours')}
            aria-activedescendant={rows.length ? `sr-${active}` : undefined} className="form-control" style={{ paddingLeft: 44 }}
            placeholder={t('search.placeholder', 'Try mango, chocolate, kulfi…')} value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }} onKeyDown={onKey} />
        </div>
        {!query && recent.length > 0 && (
          <div className="d-flex justify-content-between align-items-center mb-1">
            <span className="small fw-semibold text-soft">{t('search.recent', 'Recent searches')}</span>
            <button type="button" className="btn btn-link btn-sm p-0" onClick={clearRecent}>{t('search.clear', 'Clear')}</button>
          </div>
        )}
        <ul id="search-list" role="listbox" aria-label={t('search.list', 'Suggestions')} className="list-unstyled mb-0 search-list">
          {rows.map((row, i) => (
            <li key={i} id={`sr-${i}`} role="option" aria-selected={i === active} className={`search-row ${i === active ? 'is-active' : ''}`} onPointerEnter={() => setActive(i)} onClick={() => go(row)}>
              {row.type === 'flavour' && (<>
                <SafeImage src={row.f.image} alt="" className="search-thumb" />
                <span className="flex-grow-1"><strong>{tr(row.f.name)}</strong><span className="d-block small text-soft">{t(`cat.${row.f.category}`, row.f.category)}</span></span>
                <span className="price">{formatINR(row.f.price)}</span>
              </>)}
              {row.type === 'all' && <span><FaSearch aria-hidden="true" className="me-2" />{t('search.all', 'See all results for “{q}”', { q: q.trim() })}</span>}
              {row.type === 'recent' && <span><FaHistory aria-hidden="true" className="me-2 text-soft" />{row.r}</span>}
            </li>
          ))}
        </ul>
        {query && results.length === 0 && <p className="text-soft mt-2 mb-0" role="status">{t('search.none', 'No flavours match')} “{q.trim()}”.</p>}
      </Modal.Body>
    </Modal>
  )
}
