import { useRef, useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import DeliveryFields from './DeliveryFields'
import LoadError from '@/shared/ui/LoadError'
import useApi from '@/shared/hooks/useApi'
import { api, errorText } from '@/shared/utils/api'
import { cleanField, toAddress, toValues } from './addressValues'
import { validateCheckout } from '@/shared/utils/validation'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'

function AddressForm({ address, onSave, onCancel }) {
  const { t, tr } = useT()
  const { user } = useAuth()
  const [values, setValues] = useState(address ? { ...toValues(address), label: address.label } : { name: user.name, phone: '', address: '', pin: '', label: '' })
  const [isDefault, setDefault] = useState(address?.isDefault ?? false)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const formRef = useRef(null)

  const change = (e) => {
    const { name, value } = e.target
    setValues((v) => ({ ...v, [name]: cleanField(name, value) }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
  }
  const submit = async (e) => {
    e.preventDefault()
    const errs = { ...(values.label.trim() ? {} : { label: 'Give this address a name, like Home.' }), ...validateCheckout(values) }
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return formRef.current.querySelector(`[name="${first}"]`)?.focus()
    setBusy(true)
    setProblem('')
    try { await onSave(toAddress(values, values.label, isDefault)) } catch (err) {
      setProblem(errorText(err, tr))
      setBusy(false)
    }
  }
  return (
    <form ref={formRef} className="panel" onSubmit={submit} noValidate>
      <h3 className="h5 mb-3">{address ? t('adr.edit', 'Edit address') : t('adr.new', 'New address')}</h3>
      <Field id="label" label={t('adr.label', 'Address name')} error={errors.label}><input {...fieldProps('label', values, errors, change)} maxLength={30} placeholder={t('adr.labelHint', 'Home, office…')} autoFocus /></Field>
      <DeliveryFields values={values} errors={errors} onChange={change} />
      {!address?.isDefault && (
        <label className="check-row"><input type="checkbox" className="form-check-input" checked={isDefault} onChange={(e) => setDefault(e.target.checked)} />{t('adr.makeDefault', 'Use this address by default')}</label>
      )}
      {problem && <p className="form-problem" role="alert">{problem}</p>}
      <div className="d-flex gap-2 flex-wrap mt-3">
        <button type="submit" className="btn btn-scoop" disabled={busy}>{t('adr.save', 'Save address')}</button>
        <button type="button" className="btn btn-outline-scoop" onClick={onCancel}>{t('adr.cancel', 'Cancel')}</button>
      </div>
    </form>
  )
}

/** "Saved addresses" in the account page. */
export default function Addresses() {
  const { t } = useT()
  const { show } = useToast()
  const { data, error, reload } = useApi('/me/addresses')
  const [changed, setChanged] = useState(null) // every change answers with the new list
  const [editing, setEditing] = useState(null) // address id or 'new'
  const list = changed ?? data

  const save = async (body) => {
    setChanged(editing === 'new' ? await api('/me/addresses', { method: 'POST', body }) : await api(`/me/addresses/${editing}`, { method: 'PUT', body }))
    setEditing(null)
  }
  const remove = async (a) => {
    try {
      setChanged(await api(`/me/addresses/${a.id}`, { method: 'DELETE' }))
      const { id: _, ...body } = a
      const undo = () => api('/me/addresses', { method: 'POST', body }).then(setChanged, (e) => show({ message: e.message }))
      show({ message: t('adr.removed', '{name} was deleted.', { name: a.label }), actions: [{ label: t('adr.undo', 'Undo'), onClick: undo }] })
    } catch (e) {
      show({ message: e.message })
      if (e.status === 404) { setChanged(null); reload() } // already deleted in another tab
    }
  }

  return (
    <section className="mt-5" aria-labelledby="adr-h">
      <h2 id="adr-h" className="section-title mb-3">{t('adr.title', 'Saved addresses')}</h2>
      {error && !list ? <LoadError error={error} onRetry={reload} /> : !list ? <div className="skeleton" style={{ height: 110 }} role="status" aria-label={t('adr.loading', 'Loading your addresses')} /> : (
        <>
          {list.length === 0 && editing !== 'new' && <p className="text-soft">{t('adr.none', 'Save an address to check out faster next time.')}</p>}
          <ul className="list-unstyled line-list mb-3">
            {list.map((a) => (
              <li key={a.id}>
                {editing === a.id ? <AddressForm address={a} onSave={save} onCancel={() => setEditing(null)} /> : (
                  <>
                    <strong className="fs-5">{a.label}</strong>{a.isDefault && <span className="tag ms-2">{t('adr.default', 'Default')}</span>}
                    <p className="text-soft mb-2">{a.customerName}, {a.phone}<br />{a.address}, {a.pin}</p>
                    <div className="d-flex gap-2 flex-wrap">
                      <button type="button" className="btn btn-outline-scoop" aria-label={`${t('adr.editBtn', 'Edit')} ${a.label}`} onClick={() => setEditing(a.id)}>{t('adr.editBtn', 'Edit')}</button>
                      <button type="button" className="btn btn-outline-scoop" aria-label={`${t('adr.delete', 'Delete')} ${a.label}`} onClick={() => remove(a)}>{t('adr.delete', 'Delete')}</button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
          {editing === 'new' ? <AddressForm onSave={save} onCancel={() => setEditing(null)} />
            : <button type="button" className="btn btn-scoop" onClick={() => setEditing('new')}>{t('adr.add', 'Add an address')}</button>}
        </>
      )}
    </section>
  )
}
