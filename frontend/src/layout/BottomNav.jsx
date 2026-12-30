import { NavLink, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FaHome, FaUtensils, FaShoppingBasket, FaUser, FaChartLine } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'
import { useAuth } from '@/features/auth/AuthContext'
import { useFly } from '@/features/cart/FlyContext'
import { useUI } from '@/shared/context/UIContext'

/** Thumb-friendly tab bar for phones and tablets (hidden on desktop, where the top bar has everything). */
export default function BottomNav() {
  const { user, isAdmin } = useAuth()
  const { t } = useT()
  const { badgeCount } = useFly()
  const { openCart } = useUI()
  const { pathname } = useLocation()
  const cls = ({ isActive }) => `bn-item ${isActive ? 'active' : ''}`
  const icon = (I, count) => (
    <span className="bn-ico" aria-hidden="true">
      <I />
      {count > 0 && <motion.span key={count} className="bn-badge" aria-hidden="true" initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }}>{count}</motion.span>}
    </span>
  )
  if (pathname === '/checkout') return null // one job on this page; its own bar has the total and the button
  return (
    <nav className="bottom-nav d-lg-none" aria-label={t('nav.quick', 'Quick navigation')}>
      <NavLink to="/" end className={cls}>{icon(FaHome)}<span>{t('nav.home', 'Home')}</span></NavLink>
      <NavLink to="/menu" className={cls}>{icon(FaUtensils)}<span>{t('nav.menu', 'Menu')}</span></NavLink>
      {isAdmin ? (
        <NavLink to="/admin" className={cls}>{icon(FaChartLine)}<span>{t('nav.dashboard', 'Dashboard')}</span></NavLink>
      ) : (
        <button type="button" className="bn-item" aria-haspopup="dialog" onClick={openCart}>
          {icon(FaShoppingBasket, badgeCount)}<span>{t('nav.cart', 'Cart')}</span><span className="visually-hidden">, {t('nav.items', badgeCount === 1 ? '{n} item' : '{n} items', { n: badgeCount })}</span>
        </button>
      )}
      <NavLink to={user ? '/account' : '/login'} className={cls}>{icon(FaUser)}<span>{user ? t('nav.account', 'Account') : t('nav.login', 'Log in')}</span></NavLink>
    </nav>
  )
}
