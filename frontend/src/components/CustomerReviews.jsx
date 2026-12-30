import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import LoadError from '@/shared/ui/LoadError'
import Rating from './Rating'
import SafeImage from '@/shared/ui/SafeImage'
import useApi from '@/shared/hooks/useApi'
import { getFlavour } from '@/shared/data/flavours'
import { useT } from '@/shared/context/LanguageContext'
import { shortName } from '../utils/reviews'

/** The newest reviews written by customers, each linked to the flavour it is about. Nothing at all until somebody has written one. */
export default function CustomerReviews() {
  const { data, error, reload } = useApi('/reviews/recent')
  const { t, tr } = useT()
  if (!error && !data?.length) return null
  return (
    <Container as="section" className="block" aria-labelledby="rev-title">
      <div className="block-head"><h2 id="rev-title">{t('home.rev', 'What customers wrote')}</h2></div>
      {error ? <LoadError error={error} onRetry={reload} /> : (
        <ul className="quotes list-unstyled mb-0">
          {data.map((r) => {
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
                      {flavour && !flavour.hidden && <Link to={`/menu/${flavour.id}`}>{tr(flavour.name)}</Link>}
                    </span>
                  </figcaption>
                </figure>
              </li>
            )
          })}
        </ul>
      )}
    </Container>
  )
}
