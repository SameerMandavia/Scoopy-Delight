import { AnimatePresence, motion } from 'framer-motion'
import { FaMoon, FaSun } from 'react-icons/fa'
import { useT } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'

/** variant="icon": round button with tooltip (desktop bar). variant="tile": labelled tile (mobile menu). */
export default function ThemeToggle({ variant = 'icon' }) {
  const { t } = useT()
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? t('mode.toLight', 'Switch to light mode') : t('mode.toDark', 'Switch to dark mode')
  return (
    <button type="button" className={variant === 'tile' ? 'nav-tile' : 'nav-icon'} onClick={toggle} aria-label={label} data-tip={dark ? t('mode.lightTip', 'Light mode') : t('mode.darkTip', 'Dark mode')}>
      <span className="swap-icon" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={theme} initial={{ rotate: -90, scale: 0, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
            {dark ? <FaSun /> : <FaMoon />}
          </motion.span>
        </AnimatePresence>
      </span>
      {variant === 'tile' && <span className="nav-tile-label">{dark ? t('mode.light', 'Light') : t('mode.dark', 'Dark')}</span>}
    </button>
  )
}
