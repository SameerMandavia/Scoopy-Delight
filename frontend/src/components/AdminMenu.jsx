import { useState } from 'react'
import { Link } from 'react-router-dom'
import StaffHead from './StaffHead'
import { ListBody, ListTools } from './StaffList'
import { useLocalList } from '../hooks/useList'
import { useCatalog } from '../context/CatalogContext'
import { useToast } from '../context/ToastContext'
import { FLAVOURS, LOW_STOCK, defaultPrice } from '../data/flavours'
import { api } from '../utils/api'

const SHOW = [['', 'All'], ['low', 'Low stock'], ['out', 'Not for sale']]
const FILTERS = { show: ['low', 'out'] }
const fits = { '': () => true, low: (f) => f.stock <= LOW_STOCK, out: (f) => f.soldOut || f.stock === 0 }

export default function AdminMenu() {
  const [drafts, setDrafts] = useState({})
  const { show } = useToast()
  const { refresh } = useCatalog()
  const draft = (id, field) => drafts[`${field}:${id}`]
  const setDraft = (id, field, v) => setDrafts((d) => ({ ...d, [`${field}:${id}`]: v }))
  const drop = (id, field) => setDrafts((d) => { const n = { ...d }; delete n[`${field}:${id}`]; return n })
  /** Saves one change on the server, then reloads the menu so every screen shows what was really saved. */
  const save = async (path, options, done) => {
    try {
      await api(path, options)
      await refresh()
      if (done) show({ message: done })
    } catch (e) { show({ message: e.message }) }
  }
  const patch = (f, body, done) => save(`/admin/flavours/${f.id}`, { method: 'PATCH', body }, done)
  const commit = (f, field, min, done) => {
    const raw = draft(f.id, field)
    if (raw === undefined) return
    const n = Number(raw)
    if (raw === '' || !Number.isInteger(n) || n < min || n > 9999) { show({ message: `Enter a whole-number ${field} for ${f.name}.` }); return }
    const saving = n === f[field] ? Promise.resolve() : patch(f, { [field]: n }, done?.(n))
    saving.then(() => drop(f.id, field))
  }
  const commitPrice = (f) => commit(f, 'price', 1, (n) => `${f.name} is now \u20B9${n}.`)
  const commitStock = (f) => commit(f, 'stock', 0)
  const list = useLocalList((q, { show: only }) => FLAVOURS.filter((f) => fits[only](f) && f.name.toLowerCase().includes(q)), FILTERS)
  return (
    <>
      <StaffHead id="menu"><button type="button" className="btn btn-outline-scoop" onClick={() => { if (window.confirm('Put every price and stock number back to the first ones?')) save('/admin/flavours/reset', { method: 'POST' }, 'Menu reset to defaults.') }}>Reset menu to defaults</button></StaffHead>
      <ListTools list={list} id="fq" label="Search flavours" placeholder="Name of a flavour">
        <div role="group" aria-label="Show" className="segments">{SHOW.map(([id, label]) => <button key={id} type="button" aria-pressed={list.values.show === id} onClick={() => list.change({ show: id })}>{label}</button>)}</div>
      </ListTools>
      <ListBody list={list} what="flavours" none="The menu is empty.">
      <div className="table-responsive panel p-0">
        <table className="table admin-table at-menu align-middle mb-0">
          <caption className="visually-hidden">Menu items</caption>
          <thead><tr><th scope="col">Flavour</th><th scope="col">Price (small)</th><th scope="col">Stock</th><th scope="col">Available</th></tr></thead>
          <tbody>
            {list.items.map((f) => (
              <tr key={f.id}>
                <th scope="row"><div className="at-item"><img src={f.image} alt="" width="36" height="36" className="at-pic" /><div><Link to={`/menu/${f.id}`}>{f.name}</Link><div className="small text-soft fw-normal">{f.category}{f.price !== defaultPrice(f.id) && ` \u00B7 default \u20B9${defaultPrice(f.id)}`}</div></div></div></th>
                <td data-label="Price (small)">
                  <div className="input-group input-group-sm price-input">
                    <span className="input-group-text" aria-hidden="true">{'\u20B9'}</span>
                    <input type="number" min="1" className="form-control no-spin" aria-label={`Price for ${f.name}`} value={draft(f.id, 'price') ?? f.price} onChange={(e) => setDraft(f.id, 'price', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitPrice(f)} onBlur={() => commitPrice(f)} />
                  </div>
                </td>
                <td data-label="Stock">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <input type="number" min="0" className="form-control form-control-sm no-spin stock-input" aria-label={`Stock for ${f.name}`} value={draft(f.id, 'stock') ?? f.stock} onChange={(e) => setDraft(f.id, 'stock', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && commitStock(f)} onBlur={() => commitStock(f)} />
                    {f.stock === 0 ? <span className="status-pill s-cancelled">Out of stock</span> : f.stock <= LOW_STOCK ? <span className="status-pill s-preparing">Low stock</span> : null}
                  </div>
                </td>
                <td data-label="Available">
                  <div className="form-check form-switch mb-0">
                    <input id={`av-${f.id}`} type="checkbox" role="switch" className="form-check-input" checked={!f.soldOut} onChange={(e) => patch(f, { soldOut: !e.target.checked })} />
                    <label htmlFor={`av-${f.id}`} className="form-check-label small">{f.soldOut ? 'Sold out' : 'In stock'}<span className="visually-hidden"> {f.name}</span></label>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </ListBody>
      <p className="small text-soft mt-2 mb-0">Each order takes its quantity off stock, and a flavour sells out at zero. “Low stock” starts at {LOW_STOCK} or fewer.</p>
    </>
  )
}
