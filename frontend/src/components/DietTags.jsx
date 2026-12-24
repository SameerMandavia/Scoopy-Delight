import { DIETS } from '../data/flavours'

export default function DietTags({ flavour, className = '' }) {
  const tags = DIETS.filter((d) => d.test(flavour))
  return (
    <ul className={`diet-tags list-unstyled d-flex flex-wrap gap-1 mb-0 ${className}`} aria-label="Dietary info">
      {tags.map((d) => <li key={d.id}>{d.label}</li>)}
      {!flavour.nutFree && <li className="warn">Contains nuts</li>}
    </ul>
  )
}
