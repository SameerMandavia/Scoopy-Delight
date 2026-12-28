import { useState } from 'react'
import { Container, Row, Col } from 'react-bootstrap'
import { FaMapMarkerAlt, FaPhone, FaEnvelope } from 'react-icons/fa'
import { useT } from '../context/LanguageContext'
import { validateContact } from '../utils/validation'
import { HOURS } from '../data/config'

export default function Contact() {
  const { t, tr } = useT()
  const [v, setV] = useState({ name: '', email: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)

  const change = (e) => {
    setV((s) => ({ ...s, [e.target.name]: e.target.value }))
    if (errors[e.target.name]) setErrors((er) => ({ ...er, [e.target.name]: undefined }))
    setSent(false)
  }
  const submit = (e) => {
    e.preventDefault()
    const errs = validateContact(v)
    setErrors(errs)
    if (Object.keys(errs).length === 0) { setSent(true); setV({ name: '', email: '', message: '' }) }
    else e.currentTarget.querySelector(`[name="${Object.keys(errs)[0]}"]`)?.focus()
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
              <div className="mb-3"><label htmlFor="name" className="form-label fw-semibold">{t('contact.name', 'Your name')}</label><input {...f('name')} autoComplete="name" />{err('name')}</div>
              <div className="mb-3"><label htmlFor="email" className="form-label fw-semibold">{t('contact.email', 'Email')}</label><input {...f('email')} type="email" autoComplete="email" />{err('email')}</div>
              <div className="mb-3"><label htmlFor="message" className="form-label fw-semibold">{t('contact.message', 'Message')}</label><textarea {...f('message')} rows={5} />{err('message')}</div>
              <button type="submit" className="btn btn-scoop">{t('contact.send', 'Send message')}</button>
              <p role="status" className="text-success fw-semibold mt-3 mb-0">{sent ? t('contact.sent', 'Thanks! This is a demo, so your message was not really sent.') : ''}</p>
            </form>
          </Col>
          <Col lg={5}>
            <div className="mb-5">
              <h2 className="h4 mb-3">{t('contact.visit', 'Visit us')}</h2>
              <p className="d-flex gap-2"><FaMapMarkerAlt className="mt-1 flex-shrink-0" aria-hidden="true" /> {t('contact.address', '12 Sweet Lane, Bandra West, Mumbai 400050')}</p>
              <p className="d-flex gap-2"><FaPhone className="mt-1 flex-shrink-0" aria-hidden="true" /> <a href="tel:+919800000000">+91 98000 00000</a></p>
              <p className="d-flex gap-2 mb-0"><FaEnvelope className="mt-1 flex-shrink-0" aria-hidden="true" /> <a href="mailto:hello@scoopydelight.example">hello@scoopydelight.example</a></p>
            </div>
            <div>
              <h2 className="h4">{t('hours.title', 'Opening hours')}</h2>
              <dl className="mb-0">{HOURS.map(([d, h]) => <div className="d-flex justify-content-between flex-wrap border-bottom py-2" key={d}><dt className="fw-normal">{t(`hours.${d}`, d)}</dt><dd className="mb-0 fw-semibold">{tr(h)}</dd></div>)}</dl>
            </div>
          </Col>
        </Row>
      </Container>
    </>
  )
}
