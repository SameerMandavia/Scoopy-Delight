import LoadError from '@/shared/ui/LoadError'
import useApi from '@/shared/hooks/useApi'
import { useT } from '@/shared/context/LanguageContext'
import { Link } from 'react-router-dom'

const KINDS = { EARNED: 'Earned', USED: 'Used', RETURNED: 'Returned, order cancelled', REMOVED: 'Removed, order cancelled' }

/** Balance and history in the account page. */
export default function Points() {
  const { t, locale } = useT()
  const { data, error, reload } = useApi('/me/points', { every: 30000 })
  return (
    <section className="mt-5" aria-labelledby="pts-h">
      <h2 id="pts-h" className="section-title mb-3">{t('pts.title', 'Scoop points')}</h2>
      {error ? <LoadError error={error} onRetry={reload} /> : !data ? <div className="skeleton" style={{ height: 110 }} role="status" aria-label={t('pts.loading', 'Loading your points')} /> : (
        <>
          <div className="points-now">
            <strong>{t('pts.have', 'You have {n} points', { n: data.balance })}</strong>
            <p className="mb-0">{t('pts.how', 'You get 1 point for every ₹10 you spend on items, when the order is delivered. 1 point is ₹1 off a later order.')}</p>
          </div>
          {data.history.length > 0 && (
            <ul className="list-unstyled line-list points-log mb-0" aria-label={t('pts.history', 'Points history')}>
              {data.history.map((e) => (
                <li key={`${e.orderCode}${e.kind}`}>
                  <span>{t(`pts.${e.kind}`, KINDS[e.kind])}<br /><span className="small text-soft">{new Date(e.at).toLocaleDateString(locale, { dateStyle: 'medium' })}, <Link to={`/track/${e.orderCode}`}>{e.orderCode}</Link></span></span>
                  <strong>{e.points > 0 ? '+' : '−'}{Math.abs(e.points)}</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
