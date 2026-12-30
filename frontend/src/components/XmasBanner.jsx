import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useSeason } from '@/shared/context/SeasonContext'
import { useT } from '@/shared/context/LanguageContext'
import useOffer from '../hooks/useOffer'
import { couponFor } from '@/shared/utils/coupons'
import { daysToChristmas } from '../utils/christmas'
import { useToast } from '@/shared/context/ToastContext'

const CODE = 'XMAS10'

/** Christmas countdown with a copyable coupon code. Only shown in the Christmas theme; after Christmas only the offer stays. */
export default function XmasBanner() {
  const { season } = useSeason()
  const { show } = useToast()
  const { t, tr } = useT()
  const offer = useOffer(season === 'christmas' ? CODE : null)
  if (season !== 'christmas') return null
  const d = daysToChristmas()
  if (d === null && !offer) return null
  const headline = d === null ? null : d === 0 ? t('xmas.today', 'Merry Christmas! 🎅 Treat yourself today') : d === 1 ? t('xmas.tomorrow', 'Christmas is tomorrow! 🎄') : t('xmas.days', '🎄 {n} days to Christmas', { n: d })
  const names = couponFor(offer, t, tr)
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE); show({ message: t('rain.copied', 'Code {code} copied. Apply it in your cart.', { code: CODE }) }) }
    catch { show({ message: t('rain.use', 'Use code {code} in your cart for {p}% off.', { code: CODE, p: offer.percent }) }) }
  }
  return (
    <section className="xmas-banner" aria-label={t('xmas.label', 'Christmas offer')}>
      <Container className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-4 text-center">
        {headline && <strong className="xmas-head">{headline}</strong>}
        {offer && <span>{t('xmas.offer', 'Festive offer: {p}% off with code', { p: offer.percent })}</span>}
        {offer && <button type="button" className="xmas-code" onClick={copy} aria-label={t('rain.copy', 'Copy coupon code {code}', { code: CODE })}>{CODE}</button>}
        {names && <span>{t('cart.worksOn', 'Works on: {names}', { names })}</span>}
        <Link to="/menu" className="xmas-link">{t('rain.order', 'Order now')}</Link>
      </Container>
    </section>
  )
}
