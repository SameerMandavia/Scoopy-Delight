import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FaBell } from 'react-icons/fa'
import { STATUS_EMOJI, useNotifications } from '../context/NotificationContext'
import { useAuth } from '../context/AuthContext'
import { useT } from '../context/LanguageContext'

const ago = (t) => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000))
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : new Date(t).toLocaleDateString()
}

/** Bell with an unread badge and a dropdown list of order updates. Hidden for admins. */
export default function NotificationBell({ variant = 'icon' }) {
  const { list, unread, markAllRead, clearAll } = useNotifications()
  const { isAdmin } = useAuth()
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const btn = useRef(null)
  const panel = useRef(null)

  useEffect(() => { if (open && variant === 'tile') panel.current?.scrollIntoView({ block: 'nearest' }) }, [open, variant])

  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key) }
  }, [open])

  if (isAdmin) return null
  const label = t('nav.notifications', 'Notifications')
  return (
    <div className={`notif ${variant === 'tile' ? 'notif-tile' : ''}`} ref={root}>
      <button ref={btn} type="button" className={variant === 'tile' ? 'nav-tile' : 'nav-icon'} aria-haspopup="true" aria-expanded={open}
        aria-label={unread ? `${label}, ${unread} unread` : label} data-tip={label}
        onClick={() => { setOpen((o) => !o); if (!open) markAllRead() }}>
        <span className="swap-icon" aria-hidden="true"><FaBell /></span>
        {variant === 'tile' && <span className="nav-tile-label">{label}</span>}
        {unread > 0 && <span className="fav-count" aria-hidden="true">{unread}</span>}
      </button>
      {open && (
        <div ref={panel} className="notif-panel" role="region" aria-label={label}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h2 className="h6 mb-0">{label}</h2>
            {list.length > 0 && <button type="button" className="btn btn-link btn-sm p-0" onClick={clearAll}>{t('notif.clear', 'Clear all')}</button>}
          </div>
          {list.length === 0 ? <p className="small text-soft mb-0">{t('notif.empty', 'No notifications yet.')}</p> : (
            <ul className="list-unstyled mb-0">
              {list.map((n) => (
                <li key={n.id}>
                  <Link to={`/track/${n.orderId}`} className="notif-item" onClick={() => setOpen(false)}>
                    <span aria-hidden="true" className="notif-emoji">{STATUS_EMOJI[n.status]}</span>
                    <span><span className="d-block">{n.text}</span><span className="small text-soft">{ago(n.at)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
