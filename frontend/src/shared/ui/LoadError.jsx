import { useT } from '../context/LanguageContext'

/** "Could not load" panel with a retry button. */
export default function LoadError({ error, onRetry }) {
  const { t, tr } = useT()
  return (
    <div className="panel" role="alert">
      <p className="mb-2">{tr(error.message)}</p>
      {onRetry && <button type="button" className="btn btn-sm btn-outline-scoop" onClick={onRetry}>{t('err.retry', 'Try again')}</button>}
    </div>
  )
}
