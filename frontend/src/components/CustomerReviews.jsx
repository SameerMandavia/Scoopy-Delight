import { Link } from 'react-router-dom'
import LoadError from './LoadError'
import Rating from './Rating'
import SafeImage from './SafeImage'
import useApi from '../hooks/useApi'
import { getFlavour } from '../data/flavours'
import { getSampleReviews } from '../data/sampleReviews'
import { useT } from '../context/LanguageContext'
import { shortName } from '../utils/reviews'

const SAMPLES = ['mango-sorbet', 'chocolate-fudge', 'kesar-pista-kulfi']
/** Until three customers have written, demo reviews fill the row. They are always marked as samples. */
const samples = () => SAMPLES.map((id) => ({ ...getSampleReviews(getFlavour(id))[0], flavourId: id }))

/** The newest reviews written by customers, each linked to the flavour it is about. */
export default function CustomerReviews() {
  const { data, error, loading, reload } = useApi('/reviews/recent')
  const { t, tr } = useT()
  if (error) return <LoadError error={error} onRetry={reload} />
  if (loading) {
    return (
      <div className="quotes" role="status" aria-label={t('home.revLoading', 'Loading reviews')}>
        {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 150 }} />)}
      </div>
    )
  }
  return (
    <ul className="quotes list-unstyled mb-0">
      {[...data, ...samples().slice(0, Math.max(0, 3 - data.length))].map((r) => {
        const flavour = getFlavour(r.flavourId)
        return (
          <li key={r.id}>
            <figure className="quote">
              <Rating value={r.rating} />
              <blockquote>{r.text}</blockquote>
              <figcaption>
                {flavour && <SafeImage src={flavour.image} alt="" />}
                <span>
                  <strong>{shortName(r.name)}</strong>
                  {r.sample && <span className="tag">{t('rev.sample', 'Sample review')}</span>}
                  {flavour && <Link to={`/menu/${flavour.id}`}>{tr(flavour.name)}</Link>}
                </span>
              </figcaption>
            </figure>
          </li>
        )
      })}
    </ul>
  )
}
