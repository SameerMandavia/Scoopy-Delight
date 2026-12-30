import { useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import useApi from '@/shared/hooks/useApi'
import { api } from '@/shared/utils/api'
import { useToast } from '@/shared/context/ToastContext'

function AlertForm({ alert }) {
  const [values, setValues] = useState({ alertEmail: alert.email })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { show } = useToast()
  const submit = async (e) => {
    e.preventDefault()
    const input = e.currentTarget.elements.alertEmail, email = values.alertEmail.trim()
    if (email && !/^[^\s,;]+@[^\s,;]+\.[^\s,;]+$/.test(email)) { setError('Enter one valid email address.'); return input.focus() }
    setBusy(true)
    try {
      const saved = await api('/admin/order-alert', { method: 'PUT', body: { email } })
      setValues({ alertEmail: saved.email })
      show({ message: saved.email ? `New orders are sent to ${saved.email}.` : 'Order emails are off.' })
    } catch (err) { setError(err.errors?.email ?? err.message) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} noValidate>
      <Field id="alertEmail" label="Send new orders to" error={error} hint="Leave it empty for no emails.">
        <input {...fieldProps('alertEmail', values, { alertEmail: error }, (e) => { setValues({ alertEmail: e.target.value }); setError('') })} type="email" maxLength={254} autoComplete="email" />
      </Field>
      {!alert.canSend && <p className="form-problem">This server cannot send emails yet. Set MAIL_API_KEY and MAIL_FROM on the server first; the README explains how.</p>}
      <button type="submit" className="btn btn-scoop" disabled={busy}>Save email</button>
    </form>
  )
}

/** An email to the shop for every new order. Its own form, because the address is private and the other shop details are not. */
export default function OrderAlert() {
  const { data, error } = useApi('/admin/order-alert')
  return (
    <section className="panel" aria-labelledby="shop-alert">
      <div className="set-about">
        <h2 id="shop-alert">Order emails</h2>
        <p>An email for each new order, and when a customer cancels one. Useful when nobody is looking at the Kitchen page.</p>
      </div>
      <div>{error ? <p className="form-problem" role="alert">{error.message}</p> : data ? <AlertForm alert={data} /> : <div className="skeleton" style={{ height: 130 }} role="status" aria-label="Loading the order emails" />}</div>
    </section>
  )
}
