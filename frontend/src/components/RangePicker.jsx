import { RANGES } from '../utils/range'

export default function RangePicker({ value, onChange }) {
  return (
    <div role="group" aria-label="Date range" className="segments">
      {RANGES.map(([id, label]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>)}
    </div>
  )
}
