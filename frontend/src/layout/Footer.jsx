import { Link } from 'react-router-dom'
import { useSeason } from '@/shared/context/SeasonContext'
import { useT } from '@/shared/context/LanguageContext'
import { Container, Row, Col } from 'react-bootstrap'
import { FaIceCream, FaInstagram, FaFacebookF, FaXTwitter } from 'react-icons/fa6'
import WaveDivider from './WaveDivider'
import InstallButton from './InstallButton'
import { useEffects } from '@/shared/context/EffectsContext'
import MotionToggle from './MotionToggle'
import ChefToggle from './ChefToggle'
import { useSound } from '@/shared/context/SoundContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { SHOP } from '@/shared/data/config'

export default function Footer() {
  const { trail, toggleTrail } = useEffects()
  const { enabled: sound, toggle: toggleSound } = useSound()
  const { t } = useT()
  const { season } = useSeason()
  useCatalog() // re-draw when the shop's links arrive
  const { instagram, facebook, x } = SHOP.contact
  const social = [[instagram, 'Instagram', FaInstagram], [facebook, 'Facebook', FaFacebookF], [x, 'X (Twitter)', FaXTwitter]].filter(([url]) => url)
  return (
    <>
      <div style={{ background: 'var(--sd-cream)', lineHeight: 0, position: 'relative' }}>
        <WaveDivider fill="var(--sd-purple-deep)" />
        {season === 'rainy' && (
          <svg className="wave rain-edge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            {[90, 260, 430, 610, 790, 980, 1150, 1320].map((x, i) => <ellipse key={x} className="ripple" cx={x} cy={i % 2 ? 100 : 92} rx="26" ry="5" fill="none" stroke="#8fcbe0" strokeWidth="2" style={{ animationDelay: -i * 0.4 + 's' }} />)}
          </svg>
        )}
        {season === 'christmas' && (
          <svg className="wave snow-edge" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M0,64 C120,100 240,100 360,64 C480,28 600,28 720,64 C840,100 960,100 1080,64 C1200,28 1320,28 1440,64" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
      </div>
      <footer className="footer" style={{ marginTop: -1 }}>
        <Container>
          <Row className="g-4">
            <Col md={5}>
              <h2 className="h4 d-flex align-items-center gap-2"><FaIceCream aria-hidden="true" /> Scoopy Delight</h2>
              <p>{t('footer.tagline', 'Handcrafted small-batch ice cream, made fresh every morning and delivered with a smile.')}</p>
            </Col>
            <Col xs={6} md={3}>
              <h3 className="h6">{t('footer.explore', 'Explore')}</h3>
              <ul className="list-unstyled d-grid gap-1">
                <li><Link to="/menu">{t('nav.menu', 'Menu')}</Link></li>
                <li><Link to="/cart">{t('nav.cart', 'Cart')}</Link></li>
                <li><Link to="/track">{t('footer.track', 'Track order')}</Link></li>
                <li><Link to="/about">{t('nav.about', 'About us')}</Link></li>
                <li><Link to="/contact">{t('nav.contact', 'Contact')}</Link></li>
              </ul>
            </Col>
            <Col xs={6} md={4}>
              {social.length > 0 && <>
                <h3 className="h6">{t('footer.follow', 'Follow us')}</h3>
                <div className="d-flex gap-3 fs-4 mb-3">
                  {social.map(([url, name, Icon]) => <a key={name} href={url} aria-label={name} target="_blank" rel="noreferrer"><Icon /></a>)}
                </div>
              </>}
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-outline-light d-none d-lg-inline-block" aria-pressed={trail} onClick={toggleTrail}>
                  ✨ {t('footer.trail', 'Cursor sprinkles')} <span className="state-pill" aria-hidden="true">{trail ? t('on', 'On') : t('off', 'Off')}</span>
                </button>
                <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={sound} onClick={toggleSound}>
                  {t('footer.sound', 'Sound')} <span className="state-pill" aria-hidden="true">{sound ? t('on', 'On') : t('off', 'Off')}</span>
                </button>
                <MotionToggle />
                <span className="chef-switch"><ChefToggle /></span>
              </div>
              <InstallButton />
            </Col>
          </Row>
          <hr className="border-light opacity-25 my-4" />
          <p className="small mb-0 text-center">© {new Date().getFullYear()} Scoopy Delight.</p>
        </Container>
      </footer>
    </>
  )
}
