import { useState } from 'react'
import Field, { fieldProps } from '@/shared/ui/Field'
import LoadError from '@/shared/ui/LoadError'
import StaffHead from '../components/StaffHead'
import { AdminSkeleton } from '@/shared/ui/Skeleton'
import useApi from '@/shared/hooks/useApi'
import { api } from '@/shared/utils/api'
import { validateSignup } from '@/features/auth/auth'
import { useToast } from '@/shared/context/ToastContext'

const NEW = { name: '', email: '', password: '' }

/** A new login, or (with `person`) a new password for an old one. The password is readable: you have to tell it to somebody. */
function LoginForm({ person, onDone, onCancel }) {
  const [values, setValues] = useState(NEW)
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const change = ({ target: { name, value } }) => { setValues((v) => ({ ...v, [name]: value })); setErrors((e) => ({ ...e, [name]: undefined })) }
  const submit = async (e) => {
    e.preventDefault()
    const all = validateSignup({ ...values, confirm: values.password })
    const errs = person ? (all.password ? { password: all.password } : {}) : all
    setErrors(errs)
    setProblem('')
    const first = Object.keys(errs)[0]
    if (first) return e.currentTarget.querySelector(`[name="${first}"]`).focus()
    setBusy(true)
    try {
      if (person) await api(`/admin/staff/${person.id}/password`, { method: 'PUT', body: { password: values.password } })
      else await api('/admin/staff', { method: 'POST', body: values })
      onDone(person ? `${person.name} has a new password and must log in again.` : `${values.name.trim()} can log in now.`)
    } catch (err) {
      setErrors(err.errors ?? {})
      setProblem(err.errors ? '' : err.message)
      setBusy(false)
    }
  }
  const p = (name) => fieldProps(name, values, errors, change)
  return (
    <form className="panel mb-3" onSubmit={submit} noValidate autoComplete="off">
      <h2>{person ? `New password for ${person.name}` : 'New kitchen login'}</h2>
      <div className="coupon-form">
        {!person && <Field id="name" label="Name" error={errors.name}><input {...p('name')} maxLength={80} autoComplete="off" autoFocus /></Field>}
        {!person && <Field id="email" label="Email" error={errors.email} hint="They log in with it. It can be the same address for the whole kitchen."><input {...p('email')} type="email" maxLength={254} autoComplete="off" /></Field>}
        <Field id="password" label="Password" error={errors.password} hint="8 characters or more, with a letter and a number."><input {...p('password')} type="text" maxLength={72} autoComplete="off" autoCapitalize="none" spellCheck={false} autoFocus={!!person} /></Field>
      </div>
      {problem && <p className="form-problem" role="alert">{problem}</p>}
      <div className="d-flex gap-2 flex-wrap">
        <button type="submit" className="btn btn-scoop" disabled={busy}>{person ? 'Save password' : 'Add login'}</button>
        <button type="button" className="btn btn-outline-scoop" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export default function AdminStaff({ send }) {
  const { data, error, reload } = useApi('/admin/staff')
  const [editing, setEditing] = useState(null) // a person, or 'new'
  const { show } = useToast()
  const done = (message) => { setEditing(null); reload(); show({ message }) }
  const remove = async (u) => {
    if (window.confirm(`Remove the login of ${u.name}? They are logged out at once.`) && await send(`/admin/staff/${u.id}`, { method: 'DELETE' }, `${u.name} can no longer log in.`)) { setEditing(null); reload() }
  }
  return (
    <>
      <StaffHead id="staff">{!editing && <button type="button" className="btn btn-scoop" onClick={() => setEditing('new')}>New kitchen login</button>}</StaffHead>
      {editing && <LoginForm key={editing.id ?? 'new'} person={editing === 'new' ? null : editing} onDone={done} onCancel={() => setEditing(null)} />}
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <AdminSkeleton tab="list" /> : (
        <div className="table-responsive panel p-0">
          <table className="table admin-table at-staff align-middle mb-0">
            <caption className="visually-hidden">People who can log in to the staff pages</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Access</th><th scope="col">Since</th><th scope="col"><span className="visually-hidden">Change</span></th></tr></thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <th scope="row">{u.name}</th>
                  <td data-label="Email">{u.email}</td>
                  <td data-label="Access">{u.role === 'ADMIN' ? 'Everything' : 'Kitchen only'}</td>
                  <td data-label="Since">{new Date(u.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td>
                  <td>{u.role === 'KITCHEN' && <div className="d-flex gap-2"><button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => setEditing(u)}>New password<span className="visually-hidden"> for {u.name}</span></button><button type="button" className="btn btn-outline-scoop btn-sm" onClick={() => remove(u)}>Remove<span className="visually-hidden"> {u.name}</span></button></div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small text-soft mt-2 mb-0">With a kitchen login you see the orders to make and move them on. You cannot cancel an order or open any other page.</p>
    </>
  )
}
