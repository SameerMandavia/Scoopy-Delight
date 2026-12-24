import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Container, Row, Col } from 'react-bootstrap'
import { FaSearch } from 'react-icons/fa'
import ProductCard from '../components/ProductCard'
import EmptyState from '../components/EmptyState'
import { CardSkeleton } from '../components/Skeleton'
import XmasBanner from '../components/XmasBanner'
import RainBanner from '../components/RainBanner'
import FestivalBanner from '../components/FestivalBanner'
import WaveDivider from '../components/WaveDivider'
import { FLAVOURS, DIETS, getPriceRange } from '../data/flavours'
import { CATEGORIES } from '../data/categories'
import { useT } from '../context/LanguageContext'
import { useReviews } from '../context/ReviewsContext'

const SORTS = [
  { id: 'featured', k: 'sort.featured', label: 'Featured' },
  { id: 'price-asc', k: 'sort.priceAsc', label: 'Price: low to high' },
  { id: 'price-desc', k: 'sort.priceDesc', label: 'Price: high to low' },
  { id: 'rating', k: 'sort.rating', label: 'Top rated' },
]

export default function Menu() {
  const [PRICE_MIN, PRICE_MAX] = getPriceRange()
  const [params, setParams] = useSearchParams()
  const category = CATEGORIES.some((c) => c.id === params.get('category')) ? params.get('category') : 'All'
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [sort, setSort] = useState('featured')
  const [diets, setDiets] = useState([])
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX)
  const [loading, setLoading] = useState(true)
  const { ratingOf } = useReviews()
  const { t } = useT()

  // brief placeholder so the loading state is visible, like a real data fetch
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450)
    return () => clearTimeout(t)
  }, [])

  const setCategory = (c) => {
    const next = new URLSearchParams(params)
    if (c === 'All') next.delete('category')
    else next.set('category', c)
    setParams(next, { replace: true })
  }

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = FLAVOURS.filter(
      (f) =>
        (category === 'All' || f.category === category) &&
        f.price <= maxPrice &&
        diets.every((d) => DIETS.find((x) => x.id === d).test(f)) &&
        (!q || f.name.toLowerCase().includes(q) || f.description.toLowerCase().includes(q)),
    )
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sort === 'rating') list.sort((a, b) => ratingOf(b).value - ratingOf(a).value)
    return list
  }, [query, category, sort, ratingOf, diets, maxPrice])

  const toggleDiet = (id) => setDiets((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  const reset = () => { setQuery(''); setDiets([]); setMaxPrice(PRICE_MAX); setSort('featured'); setCategory('All') }

  return (
    <>
      <XmasBanner />
      <RainBanner />
      <FestivalBanner />
      <header className="position-relative text-center" style={{ background: 'linear-gradient(160deg, var(--sd-mango-soft), var(--sd-pink-soft))', padding: '3rem 0 5rem' }}>
        <Container>
          <h1 className="display-5">{t('menu.title', 'Our Menu')}</h1>
          <p className="text-soft mb-0">{FLAVOURS.length} handcrafted flavours, one perfect scoop for you.</p>
          <Link to="/build" className="btn btn-scoop mt-3">Can’t decide? Build your own sundae</Link>
        </Container>
        <WaveDivider className="wave-bottom" />
      </header>

      <Container className="pb-5 pt-3">
        <div className="panel mb-4">
          <Row className="g-3 align-items-end">
            <Col md={7} lg={8}>
              <label htmlFor="search" className="form-label fw-semibold">{t('menu.search', 'Search flavours')}</label>
              <div className="position-relative">
                <FaSearch aria-hidden="true" className="position-absolute text-soft" style={{ left: 16, top: '50%', transform: 'translateY(-50%)' }} />
                <input id="search" type="search" className="form-control" style={{ paddingLeft: 44 }} placeholder="Try “mango” or “chocolate”" value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
            </Col>
            <Col md={5} lg={4}>
              <label htmlFor="sort" className="form-label fw-semibold">{t('menu.sort', 'Sort by')}</label>
              <select id="sort" className="form-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => <option key={s.id} value={s.id}>{t(s.k, s.label)}</option>)}
              </select>
            </Col>
          </Row>
          <div className="d-flex flex-wrap gap-2 mt-3" role="group" aria-label="Filter by category">
            {['All', ...CATEGORIES.map((c) => c.id)].map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{c === 'All' ? t('cat.All', 'All') : c}</button>
            ))}
          </div>
          <Row className="g-3 align-items-center mt-1">
            <Col md={7}>
              <div className="d-flex flex-wrap align-items-center gap-2" role="group" aria-label="Dietary filters">
                <span className="fw-semibold me-1">{t('menu.diet', 'Diet:')}</span>
                {DIETS.map((d) => (
                  <button key={d.id} type="button" className="chip" aria-pressed={diets.includes(d.id)} onClick={() => toggleDiet(d.id)}>{t(`diet.${d.id}`, d.label)}</button>
                ))}
              </div>
            </Col>
            <Col md={5}>
              <label htmlFor="price" className="form-label fw-semibold d-flex justify-content-between mb-1">
                <span>{t('menu.maxPrice', 'Max price (small)')}</span><span className="price" aria-hidden="true">₹{maxPrice}</span>
              </label>
              <input id="price" type="range" className="form-range price-range" min={PRICE_MIN} max={PRICE_MAX} step={10} value={maxPrice}
                aria-valuetext={`Up to ₹${maxPrice}`} onChange={(e) => setMaxPrice(Number(e.target.value))} />
            </Col>
          </Row>
        </div>

        <h2 className="visually-hidden">Flavours</h2>
        <p className="text-soft" aria-live="polite">{loading ? 'Loading flavours…' : t('menu.found', `${results.length} flavour${results.length === 1 ? '' : 's'} found`, { n: results.length })}</p>

        {loading ? (
          <Row className="g-4 row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <Col key={i}><CardSkeleton /></Col>)}
          </Row>
        ) : results.length === 0 ? (
          <EmptyState art="search" title={t('menu.none', 'No flavours found')} text={t('menu.noneText', 'Try a different search word or clear the filters.')} actionLabel={t('menu.clear', 'Clear filters')} onAction={reset} />
        ) : (
          <Row className="g-4 row-cols-1 row-cols-md-2 row-cols-lg-3 row-cols-xxl-4">
            <AnimatePresence mode="popLayout" initial>
              {results.map((f, i) => (
                <motion.div
                  key={f.id}
                  className="col"
                  layout
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1, transition: { delay: Math.min(i, 8) * 0.04 } }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                >
                  <ProductCard flavour={f} eagerImage={i < 4} />
                </motion.div>
              ))}
            </AnimatePresence>
          </Row>
        )}
      </Container>
    </>
  )
}
