import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { FaSearch, FaSlidersH } from 'react-icons/fa'
import ProductCard from './ProductCard'
import EmptyState from '@/shared/ui/EmptyState'
import XmasBanner from '@/features/seasons/XmasBanner'
import RainBanner from '@/features/seasons/RainBanner'
import FestivalBanner from '@/features/seasons/FestivalBanner'
import { useCatalog } from '@/shared/context/CatalogContext'
import { FLAVOURS, DIETS, getPriceRange } from '@/shared/data/flavours'
import { CATEGORIES } from '@/shared/data/categories'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { useReviews } from '@/features/reviews/ReviewsContext'
import { matches } from './search'
import { formatINR } from '@/shared/utils/pricing'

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
  const [limit, setLimit] = useState(null) // null = no limit, so a price the admin raises later is not hidden
  const maxPrice = limit ?? PRICE_MAX
  const [open, setOpen] = useState(false)
  const { isAdmin } = useAuth()
  const { version } = useCatalog() // new flavours and prices
  const { ratingOf } = useReviews()
  const { t } = useT()

  const setCategory = (c) => {
    const next = new URLSearchParams(params)
    if (c === 'All') next.delete('category')
    else next.set('category', c)
    setParams(next, { replace: true })
  }

  const results = useMemo(() => {
    const list = FLAVOURS.filter(
      (f) =>
        (category === 'All' || f.category === category) &&
        (limit === null || f.price <= limit) &&
        diets.every((d) => DIETS.find((x) => x.id === d).test(f)) &&
        matches(f, query),
    )
    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price)
    else if (sort === 'rating') list.sort((a, b) => ratingOf(b).value - ratingOf(a).value)
    return list
  }, [query, category, sort, ratingOf, diets, limit, version]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggleDiet = (id) => setDiets((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))
  const reset = () => { setQuery(''); setDiets([]); setLimit(null); setSort('featured'); setCategory('All') }

  const extras = (sort !== 'featured' ? 1 : 0) + (limit !== null ? 1 : 0)

  return (
    <>
      <XmasBanner />
      <RainBanner />
      <FestivalBanner />
      <Container className="menu-head">
        <h1>{t('menu.title', 'Our Menu')}</h1>
        {!isAdmin && <p className="mb-0">{t('menu.cant', 'Can’t pick one?')} <Link to="/build">{t('nav.build', 'Build a Sundae')}</Link></p>}
      </Container>

      <div className={`menu-tools ${open ? 'is-open' : ''}`}>
        <Container>
          <div className="menu-find">
            <div className="menu-search">
              <FaSearch aria-hidden="true" />
              <label htmlFor="search" className="visually-hidden">{t('menu.search', 'Search flavours')}</label>
              <input id="search" type="search" className="form-control" placeholder={t('menu.find', 'Search')} value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <button type="button" className="chip menu-more" aria-expanded={open} aria-controls="menu-extra" onClick={() => setOpen((o) => !o)}>
              <FaSlidersH aria-hidden="true" /> {t('menu.more', 'Sort and price')}{extras > 0 && ` (${extras})`}
            </button>
          </div>
          <div className="menu-chips">
            <div role="group" aria-label={t('menu.byCat', 'Filter by category')}>
              {['All', ...CATEGORIES.map((c) => c.id)].map((c) => (
                <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => setCategory(c)}>{t(`cat.${c}`, c)}</button>
              ))}
            </div>
            <div role="group" aria-label={t('menu.byDiet', 'Filter by diet')} className="menu-diets">
              {DIETS.map((d) => (
                <button key={d.id} type="button" className="chip" aria-pressed={diets.includes(d.id)} onClick={() => toggleDiet(d.id)}>{t(`diet.${d.id}`, d.label)}</button>
              ))}
            </div>
          </div>
          {open && (
            <div id="menu-extra" className="menu-extra">
              <div>
                <label htmlFor="sort" className="form-label fw-semibold">{t('menu.sort', 'Sort by')}</label>
                <select id="sort" className="form-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                  {SORTS.map((s) => <option key={s.id} value={s.id}>{t(s.k, s.label)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="price" className="form-label fw-semibold d-flex justify-content-between">
                  <span>{t('menu.maxPrice', 'Max price (small)')}</span><span aria-hidden="true">{formatINR(maxPrice)}</span>
                </label>
                <input id="price" type="range" className="price-range w-100" min={PRICE_MIN} max={PRICE_MAX} step={10} value={maxPrice}
                  aria-valuetext={t('menu.upTo', 'Up to ₹{n}', { n: maxPrice })} onChange={(e) => { const v = Number(e.target.value); setLimit(v >= PRICE_MAX ? null : v) }} />
              </div>
            </div>
          )}
        </Container>
      </div>

      <Container className="pb-5">
        <h2 className="visually-hidden">{t('menu.list', 'Flavours')}</h2>
        <p className="menu-count" aria-live="polite">{t('menu.found', `${results.length} flavour${results.length === 1 ? '' : 's'} found`, { n: results.length })}</p>
        {results.length === 0 ? (
          <EmptyState art="search" title={t('menu.none', 'No flavours found')} text={t('menu.noneText', 'Try a different search word or clear the filters.')} actionLabel={t('menu.clear', 'Clear filters')} onAction={reset} />
        ) : (
          <div className="flavour-grid">
            {results.map((f, i) => <ProductCard key={f.id} flavour={f} eagerImage={i < 4} />)}
          </div>
        )}
      </Container>
    </>
  )
}
