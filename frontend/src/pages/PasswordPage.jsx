import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import Field, { fieldProps } from '@/shared/ui/Field'
import { useT } from '@/shared/context/LanguageContext'
import { api, errorText } from '@/shared/utils/api'
import { validateLogin, validateSignup } from '../utils/auth'

const only = (errors, ...names) => Object.fromEntries(Object.entries(errors).filter(([k]) => names.includes(k)))

/** /forgot-password asks for the email, /reset-password#token (the link in the email) for the new password. */
export default function PasswordPage({ mode }) {
  const asking = mode === 'forgot'
  const { t, tr } = useT()
  const token = useLocation().hash.slice(1)
  const [values, setValues] = useState({ email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    setErrors((er) => ({ ...er, [e.target.name]: undefined }))
    setFormError('')
  }
  const p = (n) => fieldProps(n, values, errors, change)
  const submit = async (e) => {
    e.preventDefault()
    const errs = asking ? only(validateLogin(values), 'email') : only(validateSignup({ name: '', ...values }), 'password', 'confirm')
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return e.currentTarget.querySelector(`[name="${first}"]`)?.focus()
    setBusy(true)
    setFormError('')
    try {
      await (asking ? api('/auth/forgot', { method: 'POST', body: { email: values.email } }) : api('/auth/reset', { method: 'POST', body: { token, password: values.password } }))
      setDone(true)
    } catch (err) { setFormError(errorText(err, tr)) } finally { setBusy(false) }
  }

  const again = <Link to="/forgot-password" className="btn btn-scoop">{t('pw.again', 'Ask for a new link')}</Link>
  return (
    <Container className="py-5" style={{ maxWidth: 480 }}>
      <h1 className="display-6 mb-3">{asking ? t('pw.forgot', 'Forgot your password?') : t('pw.new', 'Choose a new password')}</h1>
      {done ? (
        <div className="panel" role="status">
          {asking ? <>
            <p>{t('pw.sent', 'If there is an account for {email}, we have sent a link to it. The link works for 30 minutes.', { email: values.email.trim() })}</p>
            <p className="mb-0 text-soft">{t('pw.spam', 'Nothing there after a few minutes? Look in the spam folder.')}</p>
          </> : <>
            <p>{t('pw.changed', 'Your password is changed. For safety, we logged you out on every device.')}</p>
            <Link to="/login" className="btn btn-scoop">{t('auth.login', 'Log in')}</Link>
          </>}
        </div>
      ) : !asking && !token ? (
        <div className="panel"><p>{t('pw.noToken', 'This link is not complete. Open the link in the email again, or ask for a new one.')}</p>{again}</div>
      ) : (
        <form className="panel" onSubmit={submit} noValidate>
          {asking ? <>
            <p className="text-soft">{t('pw.lead', 'Tell us your email and we send you a link to choose a new one.')}</p>
            <Field id="email" label={t('auth.email', 'Email')} error={errors.email}><input {...p('email')} type="email" autoComplete="email" /></Field>
          </> : <>
            <Field id="password" label={t('pw.newLabel', 'New password')} error={errors.password} hint={t('auth.rule', 'At least 8 characters, with a letter and a number.')}><input {...p('password')} aria-describedby={errors.password ? 'password-err' : 'password-hint'} type={show ? 'text' : 'password'} autoComplete="new-password" /></Field>
            <Field id="confirm" label={t('auth.confirm', 'Confirm password')} error={errors.confirm}><input {...p('confirm')} type={show ? 'text' : 'password'} autoComplete="new-password" /></Field>
            <div className="form-check mb-3"><input id="show-pw" type="checkbox" className="form-check-input" checked={show} onChange={(e) => setShow(e.target.checked)} /><label htmlFor="show-pw" className="form-check-label">{t('auth.show', 'Show password')}</label></div>
          </>}
          {formError && <div className="mb-3"><p className="invalid-msg" role="alert">{formError}</p>{!asking && again}</div>}
          <button type="submit" className="btn btn-scoop btn-lg w-100" disabled={busy}>{busy ? '…' : asking ? t('pw.send', 'Send the link') : t('pw.save', 'Save new password')}</button>
        </form>
      )}
      <p className="mt-3 text-center"><Link to="/login">{t('pw.back', 'Back to log in')}</Link></p>
    </Container>
  )
}
