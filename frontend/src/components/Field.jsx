import { useT } from '../context/LanguageContext'

/** Label, control, optional hint (hidden while there is an error) and error message. Pair it with fieldProps() so screen readers hear the error too. */
export default function Field({ id, label, error, hint, children }) {
  const { tr } = useT()
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {hint && !error && <span id={`${id}-hint`} className="small text-soft d-block mt-1">{hint}</span>}
      {error && <span id={`${id}-err`} className="invalid-msg" role="alert">{tr(error)}</span>}
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const fieldProps = (name, values, errors, onChange) => ({
  id: name, name, value: values[name], onChange,
  className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
  'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-err` : undefined,
})
