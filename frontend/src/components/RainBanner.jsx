import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useSeason } from '@/shared/context/SeasonContext'
import { useT } from '@/shared/context/LanguageContext'
import useOffer from '../hooks/useOffer'
import { couponFor } from '@/shared/utils/coupons'
import { useToast } from '@/shared/context/ToastContext'

const CODE = 'RAIN10'

/** Rainy-day offer with a copyable coupon code. Only shown in the Rainy theme. */
export default function RainBanner() {
  const { season } = useSeason()
  const { show } = useToast()
  const { t, tr } = useT()
  const offer = useOffer(season === 'rainy' ? CODE : null)
  if (!offer) return null
  const names = couponFor(offer, t, tr)
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE); show({ message: t('rain.copied', `Code ${CODE} copied. Apply it in your cart.`, { code: CODE }) }) }
    catch { show({ message: t('rain.use', `Use code ${CODE} in your cart for {p}% off.`, { code: CODE, p: offer.percent }) }) }
  }
  return (
    <section className="xmas-banner" aria-label={t('rain.label', 'Rainy day offer')}>
      <Container className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-4 text-center">
        <strong className="xmas-head">{t('rain.head', '🌧️ Rainy day? Stay cosy')}</strong>
        <span>{t('rain.offer', 'Monsoon offer: {p}% off with code', { p: offer.percent })}</span>
        <button type="button" className="xmas-code" onClick={copy} aria-label={t('rain.copy', 'Copy coupon code {code}', { code: CODE })}>{CODE}</button>
        {names && <span>{t('cart.worksOn', 'Works on: {names}', { names })}</span>}
        <Link to="/menu" className="xmas-link">{t('rain.order', 'Order now')}</Link>
      </Container>
    </section>
  )
}
