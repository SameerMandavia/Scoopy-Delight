import { motion } from 'framer-motion'
import { FREE_DELIVERY_ABOVE } from '../data/config'
import { formatINR } from '../utils/pricing'

export default function DeliveryProgress({ afterDiscount }) {
  if (afterDiscount <= 0) return null
  const target = FREE_DELIVERY_ABOVE + 1
  const left = target - afterDiscount
  const pct = Math.min(100, (afterDiscount / target) * 100)
  return (
    <div className="delivery-progress">
      <p className="small mb-1 fw-semibold">
        {left > 0 ? <>Add <span className="text-accent">{formatINR(left)}</span> more for free delivery 🚚</> : '🎉 You’ve unlocked free delivery!'}
      </p>
      <div className="progress-track" role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <motion.div className="progress-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </div>
    </div>
  )
}
