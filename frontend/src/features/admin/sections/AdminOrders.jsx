import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Modal } from 'react-bootstrap'
import Receipt from '@/features/orders/Receipt'
import StaffHead from '../components/StaffHead'
import ThemedSelect from '../components/ThemedSelect'
import { DayFilters, ListBody, ListTools, PickFilter } from '../components/StaffList'
import useList from '../useList'
import { useToast } from '@/shared/context/ToastContext'
import { api } from '@/shared/utils/api'
import { downloadInvoice } from '@/features/orders/invoice'
import { itemDetails, shortTime, STATUS, toOrder } from '@/features/orders/orders'
import { formatINR, getSize } from '@/shared/utils/pricing'
import { slotLabel } from '@/shared/utils/slots'

const STATUS_OPTS = STATUS.map((s) => ({ id: s.id, label: s.label, pill: s.id }))
const FILTERS = { status: STATUS.map((s) => s.id), from: 'day', to: 'day' }
const itemLine = (o) => o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')
const labelOf = (id) => STATUS.find((s) => s.id === id).label

/** The server builds the file (all matching orders, not only this page). */
async function downloadCsv(query) {
  const search = new URLSearchParams(query)
  search.set('zone', Intl.DateTimeFormat().resolvedOptions().timeZone)
  const res = await api(`/admin/orders/export?${search}`, { raw: true })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(await res.blob())
  a.download = `scoopy-orders-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function AdminOrders({ send }) {
  const [picked, setPicked] = useState([])
  const [bulk, setBulk] = useState('preparing')
  const [opened, setOpened] = useState(null) // the order in the window; it stays open even when a refresh moves it to another page
  const { show } = useToast()
  const list = useList('/admin/orders', { filters: FILTERS, every: 10000 })
  const { total, query, reload } = list
  const shown = useMemo(() => list.items.map(toOrder), [list.items])
  useEffect(() => { setPicked([]) }, [query]) // never change orders that are no longer in the list
  const open = opened && (shown.find((o) => o.id === opened.id) ?? opened)
  const pageIds = shown.map((o) => o.id)
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => picked.includes(id))
  const toggleAll = () => setPicked((p) => (allOnPage ? p.filter((id) => !pageIds.includes(id)) : [...new Set([...p, ...pageIds])]))
  const setStatus = async (codes, status, done) => {
    const ok = await send('/admin/orders/status', { method: 'PATCH', body: { codes, status: status.toUpperCase() } }, done)
    if (ok) setOpened((o) => (o && codes.includes(o.id) ? { ...o, status } : o))
    reload()
    return ok
  }
  const applyBulk = async () => {
    if (await setStatus(picked, bulk, `${picked.length} order${picked.length === 1 ? '' : 's'} marked ${labelOf(bulk)}.`)) setPicked([])
  }
  const exportAll = () => downloadCsv(query).then(() => show({ message: 'Orders exported to CSV.' }), (e) => show({ message: e.message }))

  return (
    <>
      <StaffHead id="orders"><button type="button" className="btn btn-outline-scoop" disabled={!total} onClick={exportAll}>Export CSV</button></StaffHead>
      <ListTools list={list} id="oq" label="Search orders" placeholder="Order no., name or phone">
        <PickFilter list={list} name="status" label="Status" options={[{ id: '', label: 'All statuses' }, ...STATUS_OPTS]} />
        <DayFilters list={list} />
      </ListTools>
      <ListBody list={list} what="orders" none="Place one from the shop and it shows up here.">
          <div className="table-responsive panel p-0">
            <table className="table admin-table at-orders align-middle mb-0">
              <caption className="visually-hidden">Orders, page {list.page} of {list.pages}</caption>
              <thead><tr><th scope="col" style={{ width: 44 }}><input type="checkbox" className="form-check-input" checked={allOnPage} onChange={toggleAll} aria-label="Select all orders on this page" /></th><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th></tr></thead>
              <tbody>
                {shown.map((o) => (
                  <tr key={o.id} className={picked.includes(o.id) ? 'row-picked' : ''}>
                    <td><input type="checkbox" className="form-check-input" checked={picked.includes(o.id)} onChange={() => setPicked((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id]))} aria-label={`Select order ${o.id}`} /></td>
                    <th scope="row">
                      <button type="button" className="btn btn-link p-0 fw-semibold" onClick={() => setOpened(o)} aria-haspopup="dialog" aria-label={`View details for order ${o.id}`}>{o.id}</button>
                      {o.sample && <span className="tag ms-1">sample</span>}
                      <div className="small text-soft fw-normal">{shortTime(o.placedAt)}</div>
                      {o.gift && <span className="tag ms-1">gift</span>}
                      {o.slotStart && <div className="small at-slot">Deliver {slotLabel(o.slotStart)}</div>}
                    </th>
                    <td data-label="Customer">{o.name}<div className="small text-soft">{o.phone ?? ''}</div></td>
                    <td data-label="Items" className="at-line" title={itemLine(o)}>{itemLine(o)}</td>
                    <td data-label="Total">{formatINR(o.total)}</td>
                    <td data-label="Status"><span className={`status-pill s-${o.status}`}>{labelOf(o.status)}</span>{o.cancelledByCustomer && <div className="small text-soft">by the customer</div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {picked.length > 0 && (
            <div className="bulk-bar" role="region" aria-label="Bulk actions">
              <strong>{picked.length} selected</strong>
              <span id="bulk-l" className="visually-hidden">New status for selected orders</span>
              <div className="bulk-sel"><ThemedSelect id="bulk-status" labelledBy="bulk-l" value={bulk} options={STATUS_OPTS} onChange={setBulk} /></div>
              <button type="button" className="btn btn-scoop btn-sm" onClick={applyBulk}>Apply</button>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => setPicked([])}>Clear</button>
            </div>
          )}
      </ListBody>

      <Modal show={!!open} onHide={() => setOpened(null)} centered aria-labelledby="od-title">
        {open && (
          <>
            <Modal.Header closeButton><Modal.Title as="h2" id="od-title" className="h5">Order {open.id}</Modal.Title></Modal.Header>
            <Modal.Body>
              <dl className="mb-3 small">
                <dt>Customer</dt><dd>{open.name} · {open.phone ?? 'no phone'}</dd>
                <dt>Placed</dt><dd>{new Date(open.placedAt).toLocaleString()}</dd>
                <dt>Delivery time</dt><dd>{open.slotStart ? slotLabel(open.slotStart) : 'As soon as possible'}</dd>
                {open.gift && <><dt>Gift from</dt><dd>{open.gift.from} · {open.gift.phone}. Call this number about payment, not the customer who gets the gift.</dd><dt>On the card</dt><dd>{open.gift.message ?? 'No message'}</dd></>}
                <dt>Delivery address</dt><dd className="mb-0">{open.address}, PIN {open.pin}</dd>
              </dl>
              <h3 className="h6">Items</h3>
              <ul className="list-unstyled small mb-2">
                {open.items.map((it, i) => <li key={i} className="d-flex justify-content-between"><span>{it.qty} × {it.name} ({getSize(it.size).label}){itemDetails(it) && <small className="d-block text-soft">{itemDetails(it)}</small>}</span><span>{formatINR(it.unit * it.qty)}</span></li>)}
              </ul>
              <p className="d-flex justify-content-between border-top pt-2 fw-semibold"><span>Total</span><span className="price">{formatINR(open.total)}</span></p>
              {open.cancelledByCustomer && <p className="small">The customer cancelled this order.</p>}
              <span id="od-status-l" className="form-label fw-semibold d-block">Status</span>
              <ThemedSelect id="od-status" labelledBy="od-status-l" value={open.status} options={STATUS_OPTS} onChange={(v) => setStatus([open.id], v, `Order ${open.id} marked ${labelOf(v)}.`)} />
            </Modal.Body>
            <Modal.Footer>
              <button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => downloadInvoice(open)}>Download invoice</button>
              <Link to={`/track/${open.id}`} className="btn btn-outline-scoop btn-sm">Open tracking page</Link>
            </Modal.Footer>
            <Receipt order={open} hiddenOnScreen />
          </>
        )}
      </Modal>
    </>
  )
}

