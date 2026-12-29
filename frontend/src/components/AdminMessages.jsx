import { useState } from 'react'
import LoadError from './LoadError'
import { AdminSkeleton } from './Skeleton'
import useApi from '../hooks/useApi'
import { useStaff } from '../context/StaffContext'
import StaffHead from './StaffHead'

/** What customers sent with the contact form: open ones first. Replies go out from the admin's own email app. */
export default function AdminMessages({ send }) {
  return <><StaffHead id="messages" /><Inbox send={send} /></>
}

function Inbox({ send }) {
  const { reloadInbox } = useStaff()
  const [page, setPage] = useState(0)
  const { data, error, reload } = useApi(`/admin/messages?page=${page}&size=20`, { every: 30000 })
  const change = async (m, options, done) => { if (await send(`/admin/messages/${m.id}`, options, done)) { reload(); reloadInbox() } }
  const remove = (m) => { if (window.confirm(`Delete the message from ${m.name}?`)) change(m, { method: 'DELETE' }, 'Message deleted.') }

  if (error) return <LoadError error={error} onRetry={reload} />
  if (!data) return <AdminSkeleton tab="list" />
  if (!data.total) return <p className="panel mb-0">No messages yet. What customers send from the Contact page shows up here.</p>
  const pages = Math.max(1, Math.ceil(data.total / data.size))
  return (
    <>
      <ul className="list-unstyled d-grid gap-3 mb-0">
        {data.items.map((m) => (
          <li key={m.id} className={`panel ${m.done ? 'is-done' : ''}`}>
            <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
              <span className="text-break"><strong>{m.name}</strong> <span className="text-soft">{m.email}</span></span>
              <span className="small text-soft">{new Date(m.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}{m.done && <span className="status-pill s-delivered ms-2">Done</span>}</span>
            </div>
            <p className="text-break" style={{ whiteSpace: 'pre-wrap' }}>{m.message}</p>
            <div className="d-flex flex-wrap gap-2">
              <a className="btn btn-scoop btn-sm" href={`mailto:${encodeURIComponent(m.email).replace('%40', '@')}?subject=${encodeURIComponent('Your message to Scoopy Delight')}`} aria-label={`Reply by email to ${m.name}`}>Reply by email</a>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => change(m, { method: 'PATCH', body: { done: !m.done } })}>{m.done ? 'Open again' : 'Mark as done'}</button>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => remove(m)} aria-label={`Delete the message from ${m.name}`}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {(pages > 1 || page > 0) && (
        <nav className="d-flex align-items-center justify-content-between gap-2 mt-3" aria-label="Messages pagination">
          <button type="button" className="btn btn-outline-scoop btn-sm" disabled={page <= 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="small">Page {page + 1} of {pages}</span>
          <button type="button" className="btn btn-outline-scoop btn-sm" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      )}
    </>
  )
}
