import { AnimatePresence, motion } from 'framer-motion'
import { FaVolumeUp, FaVolumeMute } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'
import { useSound } from '@/shared/context/SoundContext'

export default function SoundToggle({ variant = 'icon' }) {
  const { t } = useT()
  const { enabled, toggle } = useSound()
  return (
    <button type="button" className={variant === 'tile' ? 'nav-tile' : 'nav-icon'} onClick={toggle} aria-pressed={enabled} aria-label={variant === 'tile' ? undefined : t('sound.label', 'Sound effects')} data-tip={enabled ? t('sound.on', 'Sound on') : t('sound.off', 'Sound off')}>
      <span className="swap-icon" aria-hidden="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(enabled)} initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.25, 1], opacity: 1 }} exit={{ scale: 0, opacity: 0 }} transition={{ duration: 0.25 }}>
            {enabled ? <FaVolumeUp /> : <FaVolumeMute />}
          </motion.span>
        </AnimatePresence>
      </span>
      {variant === 'tile' && <span className="nav-tile-label">{t('footer.sound', 'Sound')}</span>}
    </button>
  )
}
