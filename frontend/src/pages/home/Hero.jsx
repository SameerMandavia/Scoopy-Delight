import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { FLAVOURS } from '@/shared/data/flavours'
import { SHOP } from '@/shared/data/config'
import { getSeason } from '@/shared/data/seasons'
import { useSeason } from '@/shared/context/SeasonContext'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import HeroCone from './HeroCone'
import FloatingScoops from './FloatingScoops'

export default function Hero() {
  const { season } = useSeason()
  const { isAdmin } = useAuth()
  const { t } = useT()
  return (
    <section className="front" aria-labelledby="hero-title">
      <FloatingScoops />
      <Container className="front-grid">
        <div>
          {season !== 'classic' && <p className="front-season">{t(`pill.${season}`, getSeason(season).pill)}</p>}
          <h1 id="hero-title" className="front-title">{t('hero.title', 'Fresh ice cream in about 30 minutes')}</h1>
          <p className="front-lead">
            {SHOP.prices.deliveryFee === 0 ? t('hero.leadFree', '{n} flavours, churned in small batches every morning. Free delivery on every order.', { n: FLAVOURS.length }) : t('hero.lead', '{n} flavours, churned in small batches every morning. Free delivery on orders above ₹{free}.', { n: FLAVOURS.length, free: SHOP.prices.freeDeliveryAbove })}
          </p>
          <div className="front-actions">
            <Link to="/menu" className="btn btn-scoop btn-lg">{t('hero.menu', 'See the menu')}</Link>
            {!isAdmin && <Link to="/build" className="front-link">{t('nav.build', 'Build a Sundae')}</Link>}
          </div>
        </div>
        <HeroCone />
      </Container>
    </section>
  )
}
