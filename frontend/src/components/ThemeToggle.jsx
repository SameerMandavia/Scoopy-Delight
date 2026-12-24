import { AnimatePresence, motion } from 'framer-motion'
import { FaMoon, FaSun } from 'react-icons/fa'
import { useTheme } from '../context/ThemeContext'

/** variant="icon": round button with tooltip (desktop bar). variant="tile": labelled tile (mobile menu). */
export default function ThemeToggle({ variant = 'icon' }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'
  return (
    <button type="button" className={variant === 'tile' ? 'nav-tile' : 'nav-icon'} onClick={toggle} aria-label={label} data-tip={dark ? 'Light mode' : 'Dark mode'}>
      <span className="swap-icon" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={theme} initial={{ rotate: -90, scale: 0, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 90, scale: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
            {dark ? <FaSun /> : <FaMoon />}
          </motion.span>
        </AnimatePresence>
      </span>
      {variant === 'tile' && <span className="nav-tile-label">{dark ? 'Light' : 'Dark'}</span>}
    </button>
  )
}
