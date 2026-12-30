import { useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import StaffHead from '../components/StaffHead'
import { ListBody, ListTools, PickFilter } from '../components/StaffList'
import ThemedSelect from '../components/ThemedSelect'
import useList from '../useList'
import { useEffects } from '@/shared/context/EffectsContext'
import { api } from '@/shared/utils/api'
import { couponFor } from '@/shared/utils/coupons'
import { formatINR } from '@/shared/utils/pricing'
import { CATEGORIES } from '@/shared/data/categories'
import { allFlavours } from '@/shared/data/flavours'
import { useToast } from '@/shared/context/ToastContext'

const EMPTY = { code: '', percent: '10', minOrder: '0', expiresOn: '', usageLimit: '', title: '', description: '' }
const FILTERS = { state: ['on', 'off', 'expired', 'used_up'] }
const digits = (v) => v.replace(/\D/g, '')
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const rulesOf = (c) => ({ percent: c.percent, active: c.active, minOrder: c.minOrder, expiresOn: c.expiresOn, usageLimit: c.usageLimit, title: c.title, description: c.description, categories: c.categories, flavours: c.flavours })
const WORKS_ON = [{ id: 'all', label: 'Everything' }, { id: 'categories', label: 'Some categories' }, { id: 'flavours', label: 'Some flavours' }]
/** Flavours that are off the menu only when this coupon already has them. */
const choices = (kind, chosen) => (kind === 'categories' ? CATEGORIES.map((c) => ({ id: c.id, label: c.id })) : allFlavours().filter((f) => !f.hidden || chosen.includes(f.id)).map((f) => ({ id: f.id, label: f.name })))
const state = (c) => (!c.active ? ['Off', 'cancelled'] : c.expiresOn && c.expiresOn < today() ? ['Expired', 'cancelled'] : c.usageLimit && c.used >= c.usageLimit ? ['Used up', 'preparing'] : ['On', 'delivered'])

function CouponForm({ coupon, onSave, onCancel }) {
  const [values, setValues] = useState(coupon ? { code: coupon.code, percent: `${coupon.percent}`, minOrder: `${coupon.minOrder}`, expiresOn: coupon.expiresOn ?? '', usageLimit: `${coupon.usageLimit ?? ''}`, title: coupon.title, description: coupon.description } : EMPTY)
  const [limit, setLimit] = useState(coupon?.categories.length ? 'categories' : coupon?.flavours.length ? 'flavours' : 'all')
  const [chosen, setChosen] = useState({ categories: coupon?.categories ?? [], flavours: coupon?.flavours ?? [] })
  const [problem, setProblem] = useState('')
  const [errors, setErrors] = useState({})
  const change = (e) => {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: name === 'code' ? value.toUpperCase().replace(/[^A-Z0-9]/g, '') : ['expiresOn', 'title', 'description'].includes(name) ? value : digits(value) }))
    setErrors((er) => ({ ...er, [name]: undefined }))
  }
  const pick = (id) => {
    setChosen((c) => ({ ...c, [limit]: c[limit].includes(id) ? c[limit].filter((x) => x !== id) : [...c[limit], id] }))
    setErrors((er) => ({ ...er, choice: undefined }))
  }
  const submit = async (e) => {
    e.preventDefault()
    setProblem('')
    const errs = {}
    if (values.code.length < 3) errs.code = 'Use 3 to 20 letters and numbers.'
    if (!(Number(values.percent) >= 1 && Number(values.percent) <= 90)) errs.percent = 'Enter 1 to 90.'
    if (values.usageLimit !== '' && Number(values.usageLimit) < 1) errs.usageLimit = 'Enter 1 or more, or leave it empty.'
    if (limit !== 'all' && !chosen[limit].length) errs.choice = `Choose at least one ${limit === 'categories' ? 'category' : 'flavour'}.`
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return e.currentTarget.querySelector(`[name="${first}"]`).focus()
    const rules = { percent: Number(values.percent), active: coupon?.active ?? true, minOrder: Number(values.minOrder || 0), expiresOn: values.expiresOn || null, usageLimit: values.usageLimit ? Number(values.usageLimit) : null, title: values.title.trim(), description: values.description.trim(), categories: limit === 'categories' ? chosen.categories : [], flavours: limit === 'flavours' ? chosen.flavours : [] }
    try { await onSave(values.code, rules) } catch (err) { setProblem(err.errors ? Object.values(err.errors).join(' ') : err.message) }
  }
  const props = (name) => fieldProps(name, values, errors, change)
  return (
    <form className="panel mb-3" onSubmit={submit} noValidate>
      <h2 className="h5 mb-3">{coupon ? `Edit ${coupon.code}` : 'New coupon'}</h2>
      <div className="coupon-form">
        {!coupon && <Field id="code" label="Code" error={errors.code}><input {...props('code')} maxLength={20} autoComplete="off" autoFocus /></Field>}
        <Field id="percent" label="Discount (%)" error={errors.percent}><input {...props('percent')} inputMode="numeric" maxLength={2} autoFocus={!!coupon} /></Field>
        <Field id="minOrder" label="Minimum order (₹)"><input {...props('minOrder')} inputMode="numeric" maxLength={5} /></Field>
        <Field id="expiresOn" label="Last day (empty: no end)"><input {...props('expiresOn')} type="date" min={coupon ? undefined : today()} /></Field>
        <Field id="usageLimit" label="Total uses (empty: no limit)" error={errors.usageLimit}><input {...props('usageLimit')} inputMode="numeric" maxLength={6} /></Field>
      </div>
      <div className="mb-3">
        <span id="works-l" className="form-label fw-semibold d-block">Works on</span>
        <div className="works-on"><ThemedSelect id="works-on" labelledBy="works-l" value={limit} options={WORKS_ON} onChange={(v) => { setLimit(v); setErrors((er) => ({ ...er, choice: undefined })) }} /></div>
        {limit !== 'all' && (
          <fieldset className="mt-2" aria-describedby={errors.choice ? 'choice-err' : 'choice-hint'}>
            <legend className="visually-hidden">{limit === 'categories' ? 'Categories' : 'Flavours'}</legend>
            <div className="choice-grid">{choices(limit, chosen[limit]).map((o) => <label key={o.id} className="check-row"><input type="checkbox" name="choice" className="form-check-input" checked={chosen[limit].includes(o.id)} onChange={() => pick(o.id)} />{o.label}</label>)}</div>
            {errors.choice ? <span id="choice-err" className="invalid-msg" role="alert">{errors.choice}</span> : <span id="choice-hint" className="small text-soft d-block mt-1">A custom sundae gets the discount only when all its scoops are chosen here. The minimum order counts all items in the cart.</span>}
          </fieldset>
        )}
      </div>
      <fieldset className="mt-1">
        <legend className="form-label fw-semibold fs-6">Text for customers</legend>
        <p className="small text-soft">Shown in the cart when the coupon is used. It does not change the discount. Leave it empty to show nothing.</p>
        <Field id="title" label="Title" hint={`${values.title.length} of 60 characters`}><input {...props('title')} maxLength={60} placeholder="Diwali offer" /></Field>
        <Field id="description" label="Description" hint={`${values.description.length} of 200 characters`}><textarea {...props('description')} rows={2} maxLength={200} placeholder="A little extra for the festival week." /></Field>
      </fieldset>
      {problem && <p className="form-problem" role="alert">{problem}</p>}
      <div className="d-flex gap-2 flex-wrap">
        <button type="submit" className="btn btn-scoop">Save coupon</button>
        <button type="button" className="btn btn-outline-scoop" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function AdminCoupons() {
  const list = useList('/admin/coupons', { filters: FILTERS, every: 15000 })
  const { reduceMotion } = useEffects()
  const [editing, setEditing] = useState(null) // a coupon, or 'new'
  const { show } = useToast()
  const save = async (code, rules) => {
    if (editing === 'new') await api('/admin/coupons', { method: 'POST', body: { code, rules } })
    else await api(`/admin/coupons/${code}`, { method: 'PUT', body: rules })
    setEditing(null)
    list.reload()
    show({ message: `Coupon ${code} saved.` })
  }
  const edit = (c) => { setEditing(c); window.scrollTo({ top: 0, behavior: reduceMotion ? 'instant' : 'smooth' }) }
  const flip = (c) => api(`/admin/coupons/${c.code}`, { method: 'PUT', body: { ...rulesOf(c), active: !c.active } }).then(list.reload, (e) => show({ message: e.message }))

  return (
    <>
      <StaffHead id="coupons">{!editing && <button type="button" className="btn btn-scoop" onClick={() => setEditing('new')}>New coupon</button>}</StaffHead>
      {editing && <CouponForm key={editing.code ?? 'new'} coupon={editing === 'new' ? null : editing} onSave={save} onCancel={() => setEditing(null)} />}
      <ListTools list={list} id="kq" label="Search coupons" placeholder="Code or text">
        <PickFilter list={list} name="state" label="Show" options={[{ id: '', label: 'All coupons' }, { id: 'on', label: 'On' }, { id: 'off', label: 'Off' }, { id: 'expired', label: 'Expired' }, { id: 'used_up', label: 'Used up' }]} />
      </ListTools>
      <ListBody list={list} what="coupons" none="Press New coupon to make the first one.">
      <div className="table-responsive panel p-0">
        <table className="table admin-table at-coupons align-middle mb-0">
          <caption className="visually-hidden">Coupons</caption>
          <thead><tr><th scope="col">Code</th><th scope="col">Text for customers</th><th scope="col">Discount</th><th scope="col">Minimum order</th><th scope="col">Last day</th><th scope="col">Used</th><th scope="col">Active</th><th scope="col"><span className="visually-hidden">Edit</span></th></tr></thead>
          <tbody>
            {list.items.map((c) => {
              const [label, pill] = state(c)
              return (
                <tr key={c.code}>
                  <th scope="row">{c.code} <span className={`status-pill s-${pill} ms-1`}>{label}</span></th>
                  <td className="at-line at-text" title={[c.title, c.description].filter(Boolean).join('\n') || undefined}>{c.title}{c.description && <span className="text-soft"> {c.description}</span>}</td>
                  <td data-label="Discount">{c.percent}%{couponFor(c) && <div className="small text-soft at-for" title={couponFor(c)}>on {couponFor(c)}</div>}</td>
                  <td data-label="Minimum">{c.minOrder ? formatINR(c.minOrder) : 'None'}</td>
                  <td data-label="Last day">{c.expiresOn ? new Date(`${c.expiresOn}T12:00:00`).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'No end'}</td>
                  <td data-label="Used">{c.used}{c.usageLimit ? ` of ${c.usageLimit}` : ''}</td>
                  <td data-label="Active"><div className="form-check form-switch mb-0"><input type="checkbox" role="switch" className="form-check-input" checked={c.active} onChange={() => flip(c)} aria-label={`${c.code} active`} /></div></td>
                  <td><button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => edit(c)} aria-label={`Edit ${c.code}`}>Edit</button></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      </ListBody>
      <p className="small text-soft mt-2 mb-0">Coupons cannot be deleted because old orders refer to them. Switch them off instead. A cancelled order gives its use back.</p>
    </>
  )
}
