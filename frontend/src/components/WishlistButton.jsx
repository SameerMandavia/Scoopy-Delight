import { useState } from 'react'
import { motion } from 'framer-motion'
import { FaHeart, FaRegHeart } from 'react-icons/fa'
import { useWishlist } from '../context/WishlistContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'
import { useSound } from '@/shared/context/SoundContext'

const ANGLES = [0, 60, 120, 180, 240, 300]

export default function WishlistButton({ id, name, className = '' }) {
  const { has, toggle } = useWishlist()
  const { show } = useToast()
  const { play } = useSound()
  const { t } = useT()
  const [burst, setBurst] = useState(0)
  const on = has(id)

  const click = () => {
    toggle(id)
    play(on ? 'remove' : 'heart')
    if (!on) setBurst((b) => b + 1)
    show({ message: on ? t('fav.removed', '{name} removed from favourites', { name }) : t('fav.added', '{name} added to favourites', { name }) })
  }

  return (
    <motion.button
      type="button"
      className={`heart-btn ${on ? 'on' : ''} ${className}`}
      onClick={click}
      whileTap={{ scale: 0.8 }}
      aria-pressed={on}
      aria-label={t('fav.label', 'Favourite: {name}', { name })}
    >
      {on ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
      {burst > 0 && (
        <span key={burst} className="heart-burst" aria-hidden="true">
          {ANGLES.map((a) => (
            <motion.i
              key={a}
              initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
              animate={{ x: Math.cos((a * Math.PI) / 180) * 26, y: Math.sin((a * Math.PI) / 180) * 26, opacity: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          ))}
        </span>
      )}
    </motion.button>
  )
}
