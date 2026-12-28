export function CardSkeleton() {
  return (
    <div className="sd-card" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '4 / 3', borderRadius: 0 }} />
      <div className="p-3 d-grid gap-2">
        <div className="skeleton" style={{ height: 22, width: '60%' }} />
        <div className="skeleton" style={{ height: 14 }} />
        <div className="skeleton" style={{ height: 14, width: '80%' }} />
        <div className="skeleton" style={{ height: 40, marginTop: 8 }} />
      </div>
    </div>
  )
}

import ScoopLoader from './ScoopLoader'
import { useT } from '../context/LanguageContext'

export function PageSkeleton() {
  const { t } = useT()
  return (
    <div className="container py-5" role="status" aria-label={t('load.page', 'Loading page')} style={{ minHeight: '100vh' }}>
      <ScoopLoader />
      <div className="skeleton mb-4" style={{ height: 48, width: '40%' }} />
      <div className="row g-4">
        {[0, 1, 2].map((i) => (
          <div className="col-12 col-md-6 col-lg-4" key={i}><CardSkeleton /></div>
        ))}
      </div>
    </div>
  )
}

const Bar = ({ w = '100%', h = 14, className = '' }) => <div className={`skeleton ${className}`} style={{ height: h, width: w }} />

/** Placeholder shaped like the admin dashboard tabs (stat cards + chart + table). */
export function AdminSkeleton({ tab = 'overview' }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading dashboard">
      {tab === 'overview' ? (
        <>
          <div className="stat-grid mb-4">{[0, 1, 2, 3].map((i) => <div key={i} className="panel stat-card"><Bar w="50%" /><Bar w="70%" h={30} className="mt-2" /></div>)}</div>
          <div className="row g-4">
            <div className="col-lg-7"><div className="panel"><Bar w="40%" h={22} /><div className="bars">{[60, 30, 80, 55, 70, 40, 90].map((h, i) => <div key={i} className="bar-col"><div className="skeleton" style={{ width: '100%', maxWidth: 44, height: `${h}%`, borderRadius: '.6rem .6rem 0 0' }} /></div>)}</div></div></div>
            <div className="col-lg-5"><div className="panel d-grid gap-2"><Bar w="45%" h={22} />{[0, 1, 2, 3].map((i) => <Bar key={i} />)}</div></div>
          </div>
        </>
      ) : (
        <div className="panel d-grid gap-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="d-flex gap-3 align-items-center"><Bar w="22%" h={18} /><Bar w="30%" /><Bar w="18%" /><Bar w="14%" /></div>)}</div>
      )}
    </div>
  )
}

/** Placeholder shaped like the order-tracking page. */
export function TrackSkeleton() {
  const { t } = useT()
  return (
    <div className="container py-4 py-lg-5" style={{ maxWidth: 720 }} role="status" aria-busy="true" aria-label={t('load.order', 'Loading your order')}>
      <Bar w="45%" h={40} className="mb-2" /><Bar w="30%" className="mb-4" />
      <div className="panel mb-4"><Bar h={10} className="mb-4" /><Bar w="35%" h={22} className="mb-2" /><Bar w="60%" /></div>
      <div className="panel mb-4 d-grid gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="d-flex gap-3 align-items-center"><div className="skeleton" style={{ width: 32, height: 32, borderRadius: '50%' }} /><Bar w="30%" /></div>)}</div>
      <div className="panel d-grid gap-2"><Bar w="20%" h={20} /><Bar /><Bar w="85%" /></div>
    </div>
  )
}
