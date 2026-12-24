import { useEffect, useId, useRef, useState } from 'react'
import { FaChevronDown, FaCheck } from 'react-icons/fa'

/**
 * Themed dropdown (the browser's own option list can't be styled).
 * options: [{ id, label, pill? }]  - `pill` adds a coloured status dot (class suffix, e.g. "delivered").
 * Keyboard: Up/Down/Home/End move, Enter/Space choose, Esc closes (without closing a surrounding dialog), letters jump.
 */
export default function ThemedSelect({ id, labelledBy, value, options, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef(null)
  const btn = useRef(null)
  const uid = useId()
  const selected = Math.max(0, options.findIndex((o) => o.id === value))

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  useEffect(() => {
    if (open) document.getElementById(`${uid}-opt-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, uid])

  const openList = () => { setActive(selected); setOpen(true) }
  const choose = (i) => { setOpen(false); btn.current?.focus(); if (options[i].id !== value) onChange(options[i].id) }

  const onKey = (e) => {
    const last = options.length - 1
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList() }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setOpen(false) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(last, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(last) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const i = options.findIndex((o, n) => n > active && o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      const j = i >= 0 ? i : options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (j >= 0) setActive(j)
    }
  }

  const cur = options[selected]
  return (
    <div className={`tsel ${className}`} ref={root}>
      <button
        ref={btn} id={id} type="button" className="tsel-btn" role="combobox"
        aria-haspopup="listbox" aria-expanded={open} aria-controls={`${uid}-list`} aria-labelledby={labelledBy ? `${labelledBy} ${id}` : undefined}
        aria-activedescendant={open ? `${uid}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())} onKeyDown={onKey}
      >
        <span className="tsel-val">{cur.pill && <span className={`tsel-dot s-${cur.pill}`} aria-hidden="true" />}{cur.label}</span>
        <FaChevronDown className="tsel-chev" aria-hidden="true" />
      </button>
      {open && (
        <ul id={`${uid}-list`} className="tsel-list" role="listbox" aria-labelledby={labelledBy}>
          {options.map((o, i) => (
            <li
              key={o.id} id={`${uid}-opt-${i}`} role="option" aria-selected={i === selected}
              className={`tsel-opt ${i === active ? 'is-active' : ''}`}
              onPointerEnter={() => setActive(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(i)}
            >
              <span className="tsel-val">{o.pill && <span className={`tsel-dot s-${o.pill}`} aria-hidden="true" />}{o.label}</span>
              {i === selected && <FaCheck aria-hidden="true" className="tsel-check" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
