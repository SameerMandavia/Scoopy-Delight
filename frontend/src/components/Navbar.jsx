import { useEffect, useRef, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useAnimationControls, useMotionValueEvent, useScroll } from 'framer-motion'
import { FaIceCream, FaHeart, FaHome, FaUtensils, FaMagic, FaInfoCircle, FaEnvelope } from 'react-icons/fa'
import { useFly } from '@/features/cart/FlyContext'
import { useUI } from '@/shared/context/UIContext'
import { useWishlist } from '@/features/wishlist/WishlistContext'
import ThemeToggle from '@/shared/ui/ThemeToggle'
import SoundToggle from './SoundToggle'
import { FaUser, FaChartLine } from 'react-icons/fa'
import { useAuth } from '@/features/auth/AuthContext'
import { FaSearch } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'
import LanguageToggle from './LanguageToggle'
import NotificationBell from '@/features/notifications/NotificationBell'
import CartCone from '@/features/cart/CartCone'
import MotionToggle from './MotionToggle'

const LINKS = [
  { key: 'home', to: '/', label: 'Home', icon: FaHome, end: true },
  { key: 'menu', to: '/menu', label: 'Menu', icon: FaUtensils },
  { key: 'build', to: '/build', label: 'Build a Sundae', short: 'Build', icon: FaMagic },
  { key: 'about', to: '/about', label: 'About', icon: FaInfoCircle },
  { key: 'contact', to: '/contact', label: 'Contact', icon: FaEnvelope },
]

const PILL = { type: 'spring', stiffness: 420, damping: 34 }

const menuVariants = {
  hidden: { opacity: 0, y: -14, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 320, damping: 26, staggerChildren: 0.05, delayChildren: 0.05 } },
  exit: { opacity: 0, y: -10, scale: 0.97, transition: { duration: 0.16 } },
}
const itemVariants = { hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }

function AccountLink({ variant = 'icon', onNavigate }) {
  const { t } = useT()
  const { user } = useAuth()
  return (
    <NavLink
      to={user ? '/account' : '/login'}
      className={({ isActive }) => `${variant === 'tile' ? 'nav-tile' : 'nav-icon'} ${isActive ? 'active' : ''}`}
      onClick={onNavigate}
      aria-label={user ? t('nav.yourAccount', 'Your account, {name}', { name: user.name }) : t('nav.loginOr', 'Log in or sign up')}
      data-tip={user ? t('nav.account', 'Account') : t('nav.login', 'Log in')}
    >
      <span className="swap-icon" aria-hidden="true"><FaUser /></span>
      {variant === 'tile' && <span className="nav-tile-label">{user ? t('nav.account', 'Account') : t('nav.login', 'Log in')}</span>}
    </NavLink>
  )
}

function FavLink({ count, variant = 'icon', onNavigate }) {
  const { t } = useT()
  return (
    <NavLink
      to="/wishlist"
      className={({ isActive }) => `${variant === 'tile' ? 'nav-tile' : 'nav-icon'} ${isActive ? 'active' : ''}`}
      onClick={onNavigate}
      aria-label={t('nav.favSaved', 'Favourites, {n} saved', { n: count })}
      data-tip={t('nav.favourites', 'Favourites')}
    >
      <motion.span key={count} className="swap-icon" aria-hidden="true" initial={{ scale: count ? 0.5 : 1 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}>
        <FaHeart />
      </motion.span>
      {variant === 'tile' && <span className="nav-tile-label">{t('nav.favourites', 'Favourites')}</span>}
      {count > 0 && <span className="fav-count" aria-hidden="true">{count}</span>}
    </NavLink>
  )
}

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { registerCart, bump, badgeCount } = useFly()
  const { openCart } = useUI()
  const { count: favCount } = useWishlist()
  const { isAdmin } = useAuth()
  const { t } = useT()
  const { openSearch } = useUI()
  const links = isAdmin ? LINKS.filter((l) => l.to !== '/build') : LINKS
  const { pathname } = useLocation()
  const bounce = useAnimationControls()
  const burgerRef = useRef(null)
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 24))

  useEffect(() => {
    if (bump > 0) bounce.start({ scale: [1, 1.35, 0.9, 1.1, 1], rotate: [0, -12, 10, -4, 0], transition: { duration: 0.5 } })
  }, [bump, bounce])

  useEffect(() => { setOpen(false) }, [pathname])

  // Esc closes the menu (focus returns to the burger); leaving mobile width closes it too
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); burgerRef.current?.focus() } }
    const mq = window.matchMedia('(min-width: 992px)')
    const onMq = (e) => e.matches && setOpen(false)
    document.addEventListener('keydown', onKey)
    mq.addEventListener('change', onMq)
    return () => { document.removeEventListener('keydown', onKey); mq.removeEventListener('change', onMq) }
  }, [open])

  return (
    <header className={`sd-nav-wrap ${scrolled ? 'scrolled' : ''}`}>
      <div className="container">
        <nav className="sd-nav" aria-label={t('nav.main', 'Main')}>
          <Link to="/" className="sd-brand" aria-label={t('nav.brand', 'Scoopy Delight home')}>
            <motion.span className="brand-mark" aria-hidden="true" whileHover={{ rotate: [0, -14, 12, -8, 0], scale: 1.1 }} transition={{ duration: 0.5 }}>
              <FaIceCream />
            </motion.span>
            <span className="brand-word">Scoopy<span> Delight</span></span>
          </Link>

          {/* Desktop links with a pill that slides to the active page */}
          <ul className="nav-links d-none d-lg-flex">
            {links.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.end} className="nav-link-sd">
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId="nav-pill-desktop" className="nav-pill" transition={PILL} />}
                      <span className="nav-label">
                        {l.short ? <><span className="d-none d-xl-inline">{t(`nav.${l.key}`, l.label)}</span><span className="d-xl-none">{t('nav.buildShort', l.short)}</span></> : t(`nav.${l.key}`, l.label)}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="nav-actions">
            <div className="d-none d-lg-flex align-items-center gap-1">
              <FavLink count={favCount} />
              <AccountLink />
              <NotificationBell />
              <LanguageToggle />
              <ThemeToggle />
            </div>

            <button type="button" className="nav-icon nav-search" onClick={openSearch} aria-label={t('nav.search', 'Search')} aria-haspopup="dialog" data-tip={t('nav.search', 'Search')}><span className="swap-icon" aria-hidden="true"><FaSearch /></span></button>

            {/* Customers: cart is always visible (never inside the collapsible menu). Admins get a dashboard link instead. */}
            {isAdmin ? (
              <NavLink to="/admin" className="btn btn-scoop btn-sm d-inline-flex align-items-center gap-2"><FaChartLine aria-hidden="true" /> <span className="d-none d-sm-inline">{t('nav.dashboard', 'Dashboard')}</span><span className="visually-hidden d-sm-none">{t('nav.dashboard', 'Dashboard')}</span></NavLink>
            ) : (
              <motion.span animate={bounce} style={{ display: 'inline-block' }}>
                <button
                  type="button"
                  ref={registerCart}
                  className="cart-btn"
                  aria-haspopup="dialog"
                  aria-label={`${t('nav.openCart', 'Open cart')}, ${t('nav.items', badgeCount === 1 ? '{n} item' : '{n} items', { n: badgeCount })}`}
                  data-tip={t('nav.cart', 'Cart')}
                  onClick={() => { setOpen(false); openCart() }}
                >
                  <CartCone count={badgeCount} />
                  <AnimatePresence>
                    {badgeCount > 0 && (
                      <motion.span key="badge" className="cart-badge" aria-hidden="true" initial={{ scale: 0.3 }} animate={{ scale: 1 }} exit={{ scale: 0, transition: { duration: 0.15 } }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
                        {/* keyed inner span: re-pops on every count change without a second badge lingering in the DOM */}
                        <motion.span key={badgeCount} style={{ display: 'inline-block' }} initial={{ scale: 1.7 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }}>{badgeCount}</motion.span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              </motion.span>
  
              )}

            <button ref={burgerRef} type="button" className={`burger d-lg-none ${open ? 'open' : ''}`} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? t('nav.closeMenu', 'Close menu') : t('nav.openMenu', 'Open menu')} onClick={() => setOpen((o) => !o)}>
              <span /><span /><span />
            </button>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div key="backdrop" className="nav-backdrop d-lg-none" onClick={() => setOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-hidden="true" />
            <div className="container d-lg-none" key="menu-wrap">
              <motion.nav id="mobile-menu" aria-label={t('nav.mobile', 'Mobile')} className="sd-mobile-menu" variants={menuVariants} initial="hidden" animate="show" exit="exit">
                <ul className="list-unstyled mb-3">
                  {links.map((l) => (
                    <motion.li key={l.to} variants={itemVariants}>
                      <NavLink to={l.to} end={l.end} className="mobile-link" onClick={() => setOpen(false)}>
                        {({ isActive }) => (
                          <>
                            {isActive && <motion.span layoutId="nav-pill-mobile" className="nav-pill" transition={PILL} />}
                            <span className="mobile-ico" aria-hidden="true"><l.icon /></span>
                            <span className="nav-label">{t(`nav.${l.key}`, l.label)}</span>
                          </>
                        )}
                      </NavLink>
                    </motion.li>
                  ))}
                </ul>
                <motion.div variants={itemVariants} className="nav-tiles">
                  <FavLink count={favCount} variant="tile" onNavigate={() => setOpen(false)} />
                  <AccountLink variant="tile" onNavigate={() => setOpen(false)} />
                  <button type="button" className="nav-tile" onClick={() => { setOpen(false); openSearch() }} aria-haspopup="dialog"><span className="swap-icon" aria-hidden="true"><FaSearch /></span><span className="nav-tile-label">{t('nav.search', 'Search')}</span></button>
                  <NotificationBell variant="tile" />
                  <LanguageToggle variant="tile" />
                  <ThemeToggle variant="tile" />
                  <SoundToggle variant="tile" />
                </motion.div>
                <MotionToggle variant="row" />
              </motion.nav>
            </div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
