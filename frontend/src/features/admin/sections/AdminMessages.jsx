import StaffHead from '../components/StaffHead'
import { ListBody, ListTools, PickFilter } from '../components/StaffList'
import useList from '../useList'
import { useStaff } from '../StaffContext'

const FILTERS = { done: ['false', 'true'] }

/** What customers sent with the contact form: open ones first. Replies go out from the admin's own email app. */
export default function AdminMessages({ send }) {
  const { reloadInbox } = useStaff()
  const list = useList('/admin/messages', { filters: FILTERS, every: 30000 })
  const change = async (m, options, done) => { if (await send(`/admin/messages/${m.id}`, options, done)) { list.reload(); reloadInbox() } }
  const remove = (m) => { if (window.confirm(`Delete the message from ${m.name}?`)) change(m, { method: 'DELETE' }, 'Message deleted.') }

  return (
    <>
      <StaffHead id="messages" />
      <ListTools list={list} id="mq" label="Search messages" placeholder="Name, email or words in the message">
        <PickFilter list={list} name="done" label="Show" options={[{ id: '', label: 'All messages' }, { id: 'false', label: 'Open' }, { id: 'true', label: 'Done' }]} />
      </ListTools>
      <ListBody list={list} what="messages" none="What customers send from the Contact page shows up here.">
      <ul className="list-unstyled d-grid gap-3 mb-0">
        {list.items.map((m) => (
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
      </ListBody>
    </>
  )
}
