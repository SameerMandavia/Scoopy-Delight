import { useEffect, useRef, useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import ThemedSelect from './ThemedSelect'
import { CATEGORIES } from '@/shared/data/categories'
import { toHindi } from '@/shared/data/hiText'
import { api } from '@/shared/utils/api'
import { shrinkPhoto } from '../utils/photo'

const ALLERGIES = [['vegan', 'Vegan', 'No milk, egg or honey in it.'], ['eggless', 'Eggless', 'No egg in it.'], ['nutFree', 'Nut-free', 'No nuts in it, and none in the same tub or machine.']]
const TEXTS = ['name', 'description', 'nameHi', 'descriptionHi']
const EMPTY = { name: '', nameHi: '', category: '', description: '', descriptionHi: '', color: '#ff8fb1', bestseller: false, vegan: null, eggless: null, nutFree: null, price: '', stock: '40' }
/** The app has its own Hindi for the first flavours; show it, so nobody thinks it is missing. */
const hindi = (own, english) => own || (toHindi(english) === english ? '' : toHindi(english))
const start = (f) => (f ? { ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, f[k]])), nameHi: hindi(f.nameHi, f.name), descriptionHi: hindi(f.descriptionHi, f.description) } : EMPTY)

function validate(v, isNew) {
  const e = {}
  if (v.name.trim().length < 2) e.name = 'Enter the name of the flavour.'
  if (v.description.trim().length < 10) e.description = 'Write at least 10 characters about it.'
  if (!v.category) e.category = 'Choose a category.'
  if (isNew && !(Number(v.price) >= 1)) e.price = 'Enter a price in rupees.'
  if (isNew && v.stock === '') e.stock = 'Enter how many scoops you have.'
  for (const [k] of ALLERGIES) if (v[k] === null) e[k] = 'Answer yes or no.'
  if (v.vegan && v.eggless === false) e.eggless = 'A vegan flavour has no egg. Check both answers.'
  return e
}

/** A new flavour, or everything about an old one except price and stock: those are in the list, where they change all day. */
export default function FlavourForm({ flavour, onSaved, onHide, onCancel }) {
  const [values, setValues] = useState(() => start(flavour))
  const [photo, setPhoto] = useState(null) // { base64, url }
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef(null)
  const set = (name, value) => { setValues((v) => ({ ...v, [name]: value })); setErrors((e) => ({ ...e, [name]: undefined })) }
  const change = ({ target: { name, value } }) => set(name, name === 'price' || name === 'stock' ? value.replace(/\D/g, '') : value)
  const p = (name) => fieldProps(name, values, errors, change)
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url) }, [photo])

  const choose = async (e) => {
    const picked = e.target.files[0]
    e.target.value = '' // the same file again is a new choice
    if (!picked) return
    try { setPhoto(await shrinkPhoto(picked)); setErrors((er) => ({ ...er, photo: undefined })) } catch { setErrors((er) => ({ ...er, photo: 'This file cannot be read as a photo. Try a JPG or PNG.' })) }
  }
  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget, errs = validate(values, !flavour), first = Object.keys(errs)[0]
    setErrors(errs)
    setProblem('')
    if (first) return form.querySelector(`#${first}`)?.focus()
    setBusy(true)
    try {
      const body = { ...values, ...Object.fromEntries(TEXTS.map((k) => [k, values[k].trim()])), price: flavour ? null : Number(values.price), stock: flavour ? null : Number(values.stock), photo: photo?.base64 ?? null }
      await api(flavour ? `/admin/flavours/${flavour.id}` : '/admin/flavours', { method: flavour ? 'PUT' : 'POST', body })
      await onSaved(flavour ? `${body.name} is saved.` : `${body.name} is on the menu.`)
    } catch (err) {
      setErrors(err.errors ?? {})
      setProblem(err.errors ? 'Please check the fields above.' : err.message)
      setBusy(false)
    }
  }
  return (
    <form className="panel mb-3 flav-form" onSubmit={submit} noValidate>
      <h2>{flavour ? `Edit ${flavour.name}` : 'New flavour'}</h2>
      <div className="flav-grid">
        <div>
          <div className="coupon-form">
            <Field id="name" label="Name" error={errors.name}><input {...p('name')} maxLength={60} autoComplete="off" autoFocus /></Field>
            <Field id="nameHi" label="Name in Hindi (optional)" error={errors.nameHi}><input {...p('nameHi')} maxLength={60} lang="hi" autoComplete="off" /></Field>
            <div className="mb-3">
              <span id="category-l" className="form-label fw-semibold d-block">Category</span>
              <ThemedSelect id="category" labelledBy="category-l" value={values.category} options={[...(values.category ? [] : [{ id: '', label: 'Choose one' }]), ...CATEGORIES.map((c) => ({ id: c.id, label: c.id }))]} onChange={(v) => set('category', v)} />
              {errors.category && <span className="invalid-msg" role="alert">{errors.category}</span>}
            </div>
            {!flavour && <Field id="price" label="Price for a small one (₹)" error={errors.price}><input {...p('price')} inputMode="numeric" maxLength={4} autoComplete="off" /></Field>}
            {!flavour && <Field id="stock" label="Scoops in stock" error={errors.stock}><input {...p('stock')} inputMode="numeric" maxLength={4} autoComplete="off" /></Field>}
          </div>
          <Field id="description" label="Description" error={errors.description} hint={`${values.description.length} of 300 characters`}><textarea {...p('description')} rows={2} maxLength={300} /></Field>
          <Field id="descriptionHi" label="Description in Hindi (optional)" error={errors.descriptionHi} hint="Without it, customers who use Hindi read the English text."><textarea {...p('descriptionHi')} rows={2} maxLength={300} lang="hi" /></Field>
        </div>
        <div>
          <span className="form-label fw-semibold d-block">Photo</span>
          <div className="flav-photo">
            <img src={photo?.url ?? flavour?.image ?? '/images/no-photo.svg'} alt={photo ? 'The photo you chose' : flavour ? 'The photo now' : 'No photo yet'} width="160" height="120" />
            <div>
              <button type="button" id="photo" className="btn btn-outline-scoop" onClick={() => file.current.click()}>{photo || flavour ? 'Choose another photo' : 'Choose a photo'}</button>
              <input ref={file} type="file" accept="image/*" hidden onChange={choose} aria-label="Photo file" />
              <p className="small text-soft mt-2 mb-0">The middle of it is used, a little wider than high.</p>
              {errors.photo && <span className="invalid-msg" role="alert">{errors.photo}</span>}
            </div>
          </div>
          <div className="mb-3 flav-colour">
            <input id="color" name="color" type="color" className="form-control form-control-color" value={values.color} onChange={change} />
            <label htmlFor="color"><span className="fw-semibold d-block">Colour of the scoop</span><span className="small text-soft">For the drawn cones and cups.</span></label>
          </div>
        </div>
      </div>
      <fieldset className="mb-3">
        <legend className="form-label fw-semibold fs-6">Allergy information</legend>
        <p className="small text-soft">People with allergies rely on it. If you are not sure, answer No.</p>
        <div className="allergy">
          {ALLERGIES.map(([k, label, help]) => (
            <fieldset key={k} aria-describedby={`${k}-help`}>
              <legend>{label}</legend>
              <span id={`${k}-help`} className="small text-soft">{help}</span>
              <div>{[[true, 'Yes'], [false, 'No']].map(([v, text]) => <label key={text} className="check-row"><input id={v ? k : undefined} type="radio" name={k} className="form-check-input" checked={values[k] === v} onChange={() => { set(k, v); if (k === 'vegan' && v) set('eggless', true) }} />{text}</label>)}</div>
              {errors[k] && <span className="invalid-msg" role="alert">{errors[k]}</span>}
            </fieldset>
          ))}
        </div>
      </fieldset>
      <label className="check-row mb-3"><input type="checkbox" className="form-check-input" checked={values.bestseller} onChange={(e) => set('bestseller', e.target.checked)} /><span>Bestseller <span className="small text-soft">The home page shows the first four on the menu.</span></span></label>
      {problem && <p className="form-problem" role="alert">{problem}</p>}
      <div className="d-flex gap-2 flex-wrap">
        <button type="submit" className="btn btn-scoop" disabled={busy}>{flavour ? 'Save flavour' : 'Add to the menu'}</button>
        <button type="button" className="btn btn-outline-scoop" onClick={onCancel}>Cancel</button>
        {flavour && <button type="button" className="btn btn-outline-scoop ms-sm-auto" onClick={onHide}>{flavour.hidden ? 'Put back on the menu' : 'Take off the menu'}</button>}
      </div>
    </form>
  )
}
