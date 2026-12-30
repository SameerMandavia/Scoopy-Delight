import { useState } from 'react'
import { Link } from 'react-router-dom'
import FlavourForm from '../components/FlavourForm'
import StaffHead from '../components/StaffHead'
import { ListBody, ListTools } from '../components/StaffList'
import { useLocalList } from '../useList'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useEffects } from '@/shared/context/EffectsContext'
import { useToast } from '@/shared/context/ToastContext'
import { LOW_STOCK, allFlavours } from '@/shared/data/flavours'
import { api } from '@/shared/utils/api'

const SHOW = [['', 'All'], ['low', 'Low stock'], ['out', 'Not for sale']]
const FILTERS = { show: ['low', 'out'] }
const fits = { '': () => true, low: (f) => !f.hidden && f.stock <= LOW_STOCK, out: (f) => f.soldOut || f.stock === 0 } // off the menu = not for sale too

export default function AdminMenu() {
  const [drafts, setDrafts] = useState({})
  const [editing, setEditing] = useState(null) // a flavour, or 'new'
  const { reduceMotion } = useEffects()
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
  const saved = async (message) => { await refresh(); setEditing(null); show({ message }) }
  const edit = (f) => { setEditing(f); window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' }) }
  const hide = (f) => patch(f, { hidden: !f.hidden }, f.hidden ? `${f.name} is on the menu again.` : `${f.name} is off the menu. You find it here under “Not for sale”.`).then(() => setEditing(null))
  const list = useLocalList((q, { show: only }) => allFlavours().filter((f) => fits[only](f) && f.name.toLowerCase().includes(q)), FILTERS)
  return (
    <>
      <StaffHead id="menu">{!editing && <button type="button" className="btn btn-scoop" onClick={() => setEditing('new')}>New flavour</button>}<button type="button" className="btn btn-outline-scoop" onClick={() => { if (window.confirm('Put every price and stock number back to the first ones?')) save('/admin/flavours/reset', { method: 'POST' }, 'Menu reset to defaults.') }}>Reset prices and stock</button></StaffHead>
      {editing && <FlavourForm key={editing.id ?? 'new'} flavour={editing === 'new' ? null : editing} onSaved={saved} onHide={() => hide(editing)} onCancel={() => setEditing(null)} />}
      <ListTools list={list} id="fq" label="Search flavours" placeholder="Name of a flavour">
        <div role="group" aria-label="Show" className="segments">{SHOW.map(([id, label]) => <button key={id} type="button" aria-pressed={list.values.show === id} onClick={() => list.change({ show: id })}>{label}</button>)}</div>
      </ListTools>
      <ListBody list={list} what="flavours" none="The menu is empty.">
      <div className="table-responsive panel p-0">
        <table className="table admin-table at-menu align-middle mb-0">
          <caption className="visually-hidden">Menu items</caption>
          <thead><tr><th scope="col">Flavour</th><th scope="col">Price (small)</th><th scope="col">Stock</th><th scope="col">Available</th><th scope="col"><span className="visually-hidden">Edit</span></th></tr></thead>
          <tbody>
            {list.items.map((f) => (
              <tr key={f.id}>
                <th scope="row"><div className="at-item"><img src={f.image} alt="" width="36" height="36" className="at-pic" /><div>{f.hidden ? f.name : <Link to={`/menu/${f.id}`}>{f.name}</Link>}<div className="small text-soft fw-normal">{f.category}{f.price !== f.defaultPrice && `, first price \u20B9${f.defaultPrice}`}</div></div></div></th>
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
                  {f.hidden ? <span className="status-pill s-cancelled">Off the menu</span> : <div className="form-check form-switch mb-0">
                    <input id={`av-${f.id}`} type="checkbox" role="switch" className="form-check-input" checked={!f.soldOut} onChange={(e) => patch(f, { soldOut: !e.target.checked })} />
                    <label htmlFor={`av-${f.id}`} className="form-check-label small">{f.soldOut ? 'Sold out' : 'In stock'}<span className="visually-hidden"> {f.name}</span></label>
                  </div>}
                </td>
                <td><button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => edit(f)} aria-label={`Edit ${f.name}`}>Edit</button></td>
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
