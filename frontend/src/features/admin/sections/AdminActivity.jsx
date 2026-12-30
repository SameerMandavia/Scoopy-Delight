import { FaClipboardList, FaIceCream, FaPalette, FaStore, FaTags, FaUserLock } from 'react-icons/fa'
import StaffHead from '../components/StaffHead'
import { DayFilters, ListBody, ListTools, PickFilter } from '../components/StaffList'
import useApi from '@/shared/hooks/useApi'
import useList from '../useList'

const KINDS = { orders: ['Orders', FaClipboardList], menu: ['Menu', FaIceCream], coupons: ['Coupons', FaTags], shop: ['Shop details', FaStore], themes: ['Themes', FaPalette], staff: ['Staff logins', FaUserLock] }
const FILTERS = { kind: Object.keys(KINDS), actor: null, from: 'day', to: 'day' }

const dayOf = (at) => new Date(at).toDateString()
function dayName(at) {
  const day = dayOf(at), yesterday = new Date()
  if (day === yesterday.toDateString()) return 'Today'
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === yesterday.toDateString()) return 'Yesterday'
  return new Date(at).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/** "Mint Chip price ₹109 → ₹150": the new value stands out. */
function Change({ text }) {
  const i = text.lastIndexOf(' → ')
  if (i < 0) return text
  return <>{text.slice(0, i)} <span aria-hidden="true">→</span><span className="visually-hidden">changed to</span> <strong>{text.slice(i + 3)}</strong></>
}

function Line({ entry: { at, actor, kind, message } }) {
  const [label, Icon] = KINDS[kind.toLowerCase()]
  return (
    <li>
      <span className={`act-icon k-${kind.toLowerCase()}`} aria-hidden="true"><Icon /></span>
      <div className="act-what"><p><Change text={message} /></p><p className="act-meta">{label}, by {actor}</p></div>
      <time dateTime={at}>{new Date(at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</time>
    </li>
  )
}

/** Who changed what: newest first, one block for each day. */
export default function AdminActivity() {
  const list = useList('/admin/activity', { filters: FILTERS, every: 30000 })
  const { data: people } = useApi('/admin/activity/people')
  const days = []
  for (const entry of list.items) {
    if (days.at(-1)?.day !== dayOf(entry.at)) days.push({ day: dayOf(entry.at), entries: [] })
    days.at(-1).entries.push(entry)
  }
  const names = [...new Set([...(people ?? []), ...(list.values.actor ? [list.values.actor] : [])])]
  return (
    <>
      <StaffHead id="activity" />
      <ListTools list={list} id="aq" label="Search changes" placeholder="Flavour, order no., coupon or name">
        <PickFilter list={list} name="kind" label="Type" options={[{ id: '', label: 'All types' }, ...Object.entries(KINDS).map(([id, [label]]) => ({ id, label }))]} />
        <PickFilter list={list} name="actor" label="Person" options={[{ id: '', label: 'Everyone' }, ...names.map((n) => ({ id: n, label: n }))]} />
        <DayFilters list={list} />
      </ListTools>
      <ListBody list={list} what="changes" none="Change a price, stock or an order status and it shows up here.">
        {days.map(({ day, entries }) => (
          <section key={day} className="act-day" aria-labelledby={`d-${day.replaceAll(' ', '-')}`}>
            <h2 id={`d-${day.replaceAll(' ', '-')}`}>{dayName(entries[0].at)}</h2>
            <ol className="list-unstyled panel act-list">{entries.map((e) => <Line key={e.id} entry={e} />)}</ol>
          </section>
        ))}
      </ListBody>
    </>
  )
}
