import { useMemo } from 'react'
import { Row, Col } from 'react-bootstrap'
import ProductCard from './ProductCard'
import Reveal from './Reveal'
import { FLAVOURS, getFlavour } from '../data/flavours'
import { useReviews } from '../context/ReviewsContext'
import { CUSTOM_ID } from '../utils/pricing'

/** Picks flavours to suggest: same category as the seeds first, then the best rated. Never repeats anything in `exclude`. */
export default function Recommendations({ exclude = [], seeds = [], title = 'You may also like', limit = 4 }) {
  const { ratingOf } = useReviews()
  const picks = useMemo(() => {
    const skip = new Set([...exclude, CUSTOM_ID])
    const cats = new Set(seeds.map((id) => getFlavour(id)?.category).filter(Boolean))
    return FLAVOURS.filter((f) => !skip.has(f.id))
      .map((f) => ({ f, score: (cats.has(f.category) ? 10 : 0) + ratingOf(f).value + (f.bestseller ? 0.5 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.f)
  }, [exclude.join(','), seeds.join(','), ratingOf, limit]) // eslint-disable-line react-hooks/exhaustive-deps

  if (picks.length === 0) return null
  return (
    <section className="mt-5" aria-labelledby="reco-title">
      <h2 id="reco-title" className="h3 mb-3">{title}</h2>
      <Row className="g-4 row-cols-1 row-cols-sm-2 row-cols-lg-4">
        {picks.map((f, i) => (
          <Col key={f.id}><Reveal delay={i * 0.06} className="h-100"><ProductCard flavour={f} /></Reveal></Col>
        ))}
      </Row>
    </section>
  )
}
