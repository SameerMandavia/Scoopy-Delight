import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import Field, { fieldProps } from '../components/Field'
import { useT } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useSound } from '../context/SoundContext'
import { DEMO_ADMIN, validateLogin, validateSignup } from '../utils/auth'

/** One component for both /login and /signup. */
export default function AuthPage({ mode }) {
  const signupMode = mode === 'signup'
  const { user, login, signup } = useAuth()
  const { play } = useSound()
  const { t } = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const landing = (u) => from || (u.role === 'admin' ? '/admin' : '/account')
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={landing(user)} replace />

  const change = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }))
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }))
    setFormError('')
  }
  const p = (n) => fieldProps(n, values, errors, change)

  const submit = async (e) => {
    e.preventDefault()
    const errs = (signupMode ? validateSignup : validateLogin)(values)
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return e.currentTarget.querySelector(`[name="${first}"]`)?.focus()
    setBusy(true)
    const r = await (signupMode ? signup(values) : login(values))
    setBusy(false)
    if (!r.ok) {
      if (r.field) setErrors({ [r.field]: r.error })
      else setFormError(r.error)
      return
    }
    play('success')
    navigate(landing(r.user), { replace: true })
  }

  return (
    <Container className="py-5" style={{ maxWidth: 480 }}>
      <h1 className="display-6 mb-1">{signupMode ? t('auth.create', 'Create your account') : t('auth.welcome', 'Welcome back')}</h1>
      <p className="text-soft">{signupMode ? 'Save your orders and check out faster.' : 'Log in to see your orders and favourites.'}</p>
      <form className="panel" onSubmit={submit} noValidate>
        {signupMode && <Field id="name" label={t('auth.name', 'Full name')} error={errors.name}><input {...p('name')} autoComplete="name" /></Field>}
        <Field id="email" label={t('auth.email', 'Email')} error={errors.email}><input {...p('email')} type="email" autoComplete="email" /></Field>
        <Field id="password" label={t('auth.password', 'Password')} error={errors.password} hint={signupMode ? 'At least 8 characters, with a letter and a number.' : undefined}>
          <input {...p('password')} type={show ? 'text' : 'password'} autoComplete={signupMode ? 'new-password' : 'current-password'} />
        </Field>
        {signupMode && <Field id="confirm" label={t('auth.confirm', 'Confirm password')} error={errors.confirm}><input {...p('confirm')} type={show ? 'text' : 'password'} autoComplete="new-password" /></Field>}
        <div className="form-check mb-3">
          <input id="show-pw" type="checkbox" className="form-check-input" checked={show} onChange={(e) => setShow(e.target.checked)} />
          <label htmlFor="show-pw" className="form-check-label">{t('auth.show', 'Show password')}</label>
        </div>
        {formError && <p className="invalid-msg mb-3" role="alert">{formError}</p>}
        <button type="submit" className="btn btn-scoop btn-lg w-100" disabled={busy}>{busy ? '…' : signupMode ? t('auth.signup', 'Sign up') : t('auth.login', 'Log in')}</button>
      </form>
      <p className="mt-3 text-center">
        {signupMode ? <>Already have an account? <Link to="/login" state={location.state}>Log in</Link></> : <>New here? <Link to="/signup" state={location.state}>Create an account</Link></>}
      </p>
      {!signupMode && (
        <p className="small text-soft text-center mb-0">Demo admin: <code>{DEMO_ADMIN.email}</code> / <code>{DEMO_ADMIN.password}</code> (change before launch).</p>
      )}
    </Container>
  )
}
