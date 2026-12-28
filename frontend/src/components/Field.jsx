/** Label, control and error message. Pair it with fieldProps() so screen readers hear the error too. */
export default function Field({ id, label, error, children }) {
  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label fw-semibold">{label}</label>
      {children}
      {error && <span id={`${id}-err`} className="invalid-msg" role="alert">{error}</span>}
    </div>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const fieldProps = (name, values, errors, onChange) => ({
  id: name, name, value: values[name], onChange,
  className: `form-control ${errors[name] ? 'is-invalid' : ''}`,
  'aria-invalid': !!errors[name], 'aria-describedby': errors[name] ? `${name}-err` : undefined,
})
