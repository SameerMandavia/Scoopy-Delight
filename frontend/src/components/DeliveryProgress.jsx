import { useT } from '@/shared/context/LanguageContext'
import { motion } from 'framer-motion'
import { SHOP } from '@/shared/data/config'
import { formatINR } from '@/shared/utils/pricing'

export default function DeliveryProgress({ afterDiscount }) {
  const { t } = useT()
  if (afterDiscount <= 0 || SHOP.prices.deliveryFee === 0) return null
  const target = SHOP.prices.freeDeliveryAbove + 1
  const left = target - afterDiscount
  const pct = Math.min(100, (afterDiscount / target) * 100)
  const [before, after] = t('del.more', 'Add {n} more for free delivery').split('{n}')
  return (
    <div className="delivery-progress">
      <p className="small mb-1 fw-semibold">
        {left > 0 ? <>{before}<span className="text-accent">{formatINR(left)}</span>{after} 🚚</> : `🎉 ${t('del.free', 'You’ve unlocked free delivery!')}`}
      </p>
      <div className="progress-track" role="progressbar" aria-label={t('del.progress', 'Progress to free delivery')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <motion.div className="progress-fill" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
      </div>
    </div>
  )
}
