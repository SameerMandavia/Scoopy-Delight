import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useSeason } from '../context/SeasonContext'
import { useT } from '../context/LanguageContext'
import { getSeason } from '../data/seasons'

/** Greeting strip for themes that define a `banner` (Holi, Navratri). No coupon. Hidden otherwise. */
export default function FestivalBanner() {
  const { season } = useSeason()
  const { t } = useT()
  const b = getSeason(season).banner
  if (!b) return null
  const head = t(`fest.${season}.head`, b.head)
  return (
    <section className="xmas-banner" aria-label={head.replace(/^\P{L}+/u, '')}>
      <Container className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-4 text-center">
        <strong className="xmas-head">{head}</strong>
        <span>{t(`fest.${season}.text`, b.text)}</span>
        <Link to="/menu" className="xmas-link">{t('rain.order', 'Order now')}</Link>
      </Container>
    </section>
  )
}
