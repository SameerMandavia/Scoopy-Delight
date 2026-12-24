export default function Field({ id, label, error, hint, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {hint && !error && <span className="small text-soft d-block mt-1">{hint}</span>}
      {error && <span id={`${id}-err`} className="invalid-msg" role="alert">{error}</span>}
    </div>
  )
}

/** Props that wire an input to its error message. */
export const fieldProps = (name, values, errors, onChange) => ({
  id: name, name, value: values[name], onChange,
  className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
  'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-err` : undefined,
})
