import { FaMinus, FaPlus } from 'react-icons/fa'
import { MAX_QTY } from '../data/config'

export default function QuantityStepper({ value, onChange, label = 'Quantity', min = 1, max = MAX_QTY }) {
  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <FaMinus aria-hidden="true" />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`Increase ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <FaPlus aria-hidden="true" />
      </button>
    </div>
  )
}
