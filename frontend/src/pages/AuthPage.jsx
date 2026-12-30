import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import Field, { fieldProps } from '@/shared/ui/Field'
import { useT } from '@/shared/context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { useSound } from '@/shared/context/SoundContext'
import { validateLogin, validateSignup } from '../utils/auth'

/** One component for both /login and /signup. */
export default function AuthPage({ mode }) {
  const signupMode = mode === 'signup'
  const { user, login, signup } = useAuth()
  const { play } = useSound()
  const { t, tr } = useT()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from
  const landing = (u) => (u.role === 'kitchen' ? '/kitchen' : from || (u.role === 'admin' ? '/admin' : '/account'))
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
      if (r.fields) setErrors(r.fields)
      else if (r.field) setErrors({ [r.field]: r.error })
      else setFormError(r.error)
      return
    }
    play('success')
    navigate(landing(r.user), { replace: true })
  }

  return (
    <Container className="py-5" style={{ maxWidth: 480 }}>
      <h1 className="display-6 mb-1">{signupMode ? t('auth.create', 'Create your account') : t('auth.welcome', 'Welcome back')}</h1>
      <p className="text-soft">{signupMode ? t('auth.signupLead', 'Save your orders and check out faster.') : t('auth.loginLead', 'Log in to see your orders and favourites.')}</p>
      <form className="panel" onSubmit={submit} noValidate>
        {signupMode && <Field id="name" label={t('auth.name', 'Full name')} error={errors.name}><input {...p('name')} autoComplete="name" /></Field>}
        <Field id="email" label={t('auth.email', 'Email')} error={errors.email}><input {...p('email')} type="email" autoComplete="email" /></Field>
        <Field id="password" label={t('auth.password', 'Password')} error={errors.password} hint={signupMode ? t('auth.rule', 'At least 8 characters, with a letter and a number.') : undefined}>
          <input {...p('password')} aria-describedby={errors.password ? 'password-err' : signupMode ? 'password-hint' : undefined} type={show ? 'text' : 'password'} autoComplete={signupMode ? 'new-password' : 'current-password'} />
        </Field>
        {signupMode && <Field id="confirm" label={t('auth.confirm', 'Confirm password')} error={errors.confirm}><input {...p('confirm')} type={show ? 'text' : 'password'} autoComplete="new-password" /></Field>}
        {!signupMode && <p className="mb-3"><Link to="/forgot-password">{t('pw.forgot', 'Forgot your password?')}</Link></p>}
        <div className="form-check mb-3">
          <input id="show-pw" type="checkbox" className="form-check-input" checked={show} onChange={(e) => setShow(e.target.checked)} />
          <label htmlFor="show-pw" className="form-check-label">{t('auth.show', 'Show password')}</label>
        </div>
        {formError && <p className="invalid-msg mb-3" role="alert">{tr(formError)}</p>}
        <button type="submit" className="btn btn-scoop btn-lg w-100" disabled={busy}>{busy ? '…' : signupMode ? t('auth.signup', 'Sign up') : t('auth.login', 'Log in')}</button>
      </form>
      <p className="mt-3 text-center">
        {signupMode ? <>{t('auth.have', 'Already have an account?')} <Link to="/login" state={location.state}>{t('auth.do', 'Log in')}</Link></> : <>{t('auth.new', 'New here?')} <Link to="/signup" state={location.state}>{t('auth.createLink', 'Create an account')}</Link></>}
      </p>
    </Container>
  )
}
