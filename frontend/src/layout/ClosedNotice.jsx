import { closedNow } from '@/shared/data/config'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useT } from '@/shared/context/LanguageContext'
import { whenOpen } from '@/shared/utils/slots'

/** On top of every shop page while the admin has closed the shop. */
export default function ClosedNotice() {
  useCatalog() // the server says every 30 seconds whether it is still so
  const { t, tr, locale } = useT()
  const closed = closedNow()
  return (
    <div role="status">
      {closed && (
        <p className="closed-notice">
          <strong>{t('closed.now', 'We are closed right now.')}</strong>
          {closed.message && <span>{tr(closed.message)}</span>}
          {closed.until && <span>{t('closed.until', 'We open again on {when}.', { when: whenOpen(closed.until, locale) })}</span>}
        </p>
      )}
    </div>
  )
}
