import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useSeason } from '../context/SeasonContext'
import { useT } from '../context/LanguageContext'
import { useToast } from '../context/ToastContext'

const CODE = 'RAIN10'

/** Rainy-day offer with a copyable coupon code. Only shown in the Rainy theme. */
export default function RainBanner() {
  const { season } = useSeason()
  const { show } = useToast()
  const { t } = useT()
  if (season !== 'rainy') return null
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE); show({ message: t('rain.copied', `Code ${CODE} copied. Apply it in your cart.`, { code: CODE }) }) }
    catch { show({ message: t('rain.use', `Use code ${CODE} in your cart for 10% off.`, { code: CODE }) }) }
  }
  return (
    <section className="xmas-banner" aria-label="Rainy day offer">
      <Container className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-4 text-center">
        <strong className="xmas-head">{t('rain.head', '🌧️ Rainy day? Stay cosy')}</strong>
        <span>{t('rain.offer', 'Monsoon offer: 10% off with code')}</span>
        <button type="button" className="xmas-code" onClick={copy} aria-label={`Copy coupon code ${CODE}`}>{CODE}</button>
        <Link to="/menu" className="xmas-link">{t('rain.order', 'Order now')}</Link>
      </Container>
    </section>
  )
}
