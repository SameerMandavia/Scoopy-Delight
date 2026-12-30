import { useState } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { FaMapMarkerAlt, FaPhone, FaEnvelope } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'
import { validateContact } from '@/shared/utils/validation'
import { api } from '@/shared/utils/api'
import { openingHours, SHOP } from '@/shared/data/config'

export default function Contact() {
  const { t, tr } = useT()
  const shop = SHOP.contact
  const [v, setV] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const change = (e) => {
    setV((s) => ({ ...s, [e.target.name]: e.target.value }))
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }))
    setSent(false)
  }
  const submit = async (e) => {
    e.preventDefault()
    const errs = validateContact(v)
    setErrors(errs)
    setProblem('')
    const first = Object.keys(errs)[0]
    if (first) return e.currentTarget.querySelector(`[name="${first}"]`)?.focus()
    setBusy(true)
    try {
      await api('/contact', { method: 'POST', body: v })
      setSent(true)
      setV({ name: '', email: '', message: '' })
    } catch (err) { // what was typed stays in the form
      if (err.errors) setErrors(err.errors)
      else setProblem(err.message)
    } finally {
      setBusy(false)
    }
  }
  const f = (name) => ({
    id: name, name, value: v[name], onChange: change,
    className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
    'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-err` : undefined,
  })
  const err = (name) => errors[name] && <span id={`${name}-err`} className="invalid-msg" role="alert">{tr(errors[name])}</span>

  return (
    <>
      <Container className="menu-head mb-4">
        <h1>{t('contact.title', 'Contact us')}</h1>
        <p className="mb-0">{t('contact.lead', 'Questions, party orders or just a hello.')}</p>
      </Container>
      <Container className="pb-5">
        <Row className="g-4 g-lg-5">
          <Col lg={7}>
            <form className="panel" onSubmit={submit} noValidate>
              <h2 className="h4 mb-3">{t('contact.form', 'Send us a message')}</h2>
              <div className="mb-3"><label htmlFor="name" className="form-label fw-semibold">{t('contact.name', 'Your name')}</label><input {...f('name')} maxLength={80} autoComplete="name" />{err('name')}</div>
              <div className="mb-3"><label htmlFor="email" className="form-label fw-semibold">{t('contact.email', 'Email')}</label><input {...f('email')} type="email" maxLength={254} autoComplete="email" />{err('email')}</div>
              <div className="mb-3"><label htmlFor="message" className="form-label fw-semibold">{t('contact.message', 'Message')}</label><textarea {...f('message')} rows={5} maxLength={1000} />{err('message')}</div>
              {problem && <p className="form-problem" role="alert">{tr(problem)}</p>}
              <button type="submit" className="btn btn-scoop" disabled={busy}>{t('contact.send', 'Send message')}</button>
              <p role="status" className="text-success fw-semibold mt-3 mb-0">{sent ? t('contact.sent', 'Thanks! We got your message and will answer by email.') : ''}</p>
            </form>
          </Col>
          <Col lg={5}>
            {(shop.address || shop.phone || shop.email) && <div className="mb-5">
              <h2 className="h4 mb-3">{t('contact.reach', 'Reach us')}</h2>
              {shop.address && <p className="d-flex gap-2"><FaMapMarkerAlt className="mt-1 flex-shrink-0" aria-hidden="true" /> {shop.address}</p>}
              {shop.phone && <p className="d-flex gap-2"><FaPhone className="mt-1 flex-shrink-0" aria-hidden="true" /> <a href={`tel:${shop.phone.replace(/[^+\d]/g, '')}`}>{shop.phone}</a></p>}
              {shop.email && <p className="d-flex gap-2"><FaEnvelope className="mt-1 flex-shrink-0" aria-hidden="true" /> <a className="text-break" href={`mailto:${shop.email}`}>{shop.email}</a></p>}
            </div>}
            <div>
              <h2 className="h4">{t('hours.title', 'Opening hours')}</h2>
              <dl className="mb-0">{openingHours().map(([d, h]) => <div className="d-flex justify-content-between flex-wrap border-bottom py-2" key={d}><dt className="fw-normal">{t(`hours.${d}`, d)}</dt><dd className="mb-0 fw-semibold">{tr(h)}</dd></div>)}</dl>
            </div>
          </Col>
        </Row>
      </Container>
    </>
  )
}
