import { FaStar } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'

export default function Rating({ value, reviews }) {
  const { t } = useT()
  if (reviews === 0) return null // nobody has rated it yet
  return (
    <span className="rating" role="img" aria-label={reviews ? t('rating.from', 'Rated {n} out of 5 from {r} reviews', { n: value, r: reviews }) : t('rating.of', 'Rated {n} out of 5', { n: value })}>
      <FaStar aria-hidden="true" /> <strong>{value.toFixed(1)}</strong>
      {reviews != null && <span className="text-soft">({reviews})</span>}
    </span>
  )
}
