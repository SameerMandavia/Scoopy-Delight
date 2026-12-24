/** "Could not load" panel with a retry button. */
export default function LoadError({ error, onRetry }) {
  return (
    <div className="panel" role="alert">
      <p className="mb-2">{error.message}</p>
      {onRetry && <button type="button" className="btn btn-sm btn-outline-scoop" onClick={onRetry}>Try again</button>}
    </div>
  )
}
