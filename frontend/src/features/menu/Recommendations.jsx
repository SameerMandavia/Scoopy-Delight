import { useMemo } from 'react'
import ProductCard from './ProductCard'
import { useCatalog } from '@/shared/context/CatalogContext'
import { FLAVOURS, getFlavour } from '@/shared/data/flavours'
import { useT } from '@/shared/context/LanguageContext'
import { useReviews } from '@/features/reviews/ReviewsContext'
import { CUSTOM_ID } from '@/shared/utils/pricing'

/** Picks flavours to suggest: same category as the seeds first, then the best rated. Never repeats anything in `exclude`. */
export default function Recommendations({ exclude = [], seeds = [], title, limit = 4 }) {
  const { t } = useT()
  const { ratingOf } = useReviews()
  const { version } = useCatalog()
  const picks = useMemo(() => {
    const skip = new Set([...exclude, CUSTOM_ID])
    const cats = new Set(seeds.map((id) => getFlavour(id)?.category).filter(Boolean))
    return FLAVOURS.filter((f) => !skip.has(f.id))
      .map((f) => ({ f, score: (cats.has(f.category) ? 10 : 0) + ratingOf(f).value + (f.bestseller ? 0.5 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.f)
  }, [exclude.join(','), seeds.join(','), ratingOf, limit, version]) // eslint-disable-line react-hooks/exhaustive-deps

  if (picks.length === 0) return null
  return (
    <section className="mt-5" aria-labelledby="reco-title">
      <h2 id="reco-title" className="section-title mb-4">{title ?? t('reco.title', 'You may also like')}</h2>
      <div className="flavour-grid">
        {picks.map((f) => <ProductCard key={f.id} flavour={f} />)}
      </div>
    </section>
  )
}
