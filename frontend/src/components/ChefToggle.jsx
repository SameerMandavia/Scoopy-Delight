import { useEffects } from '../context/EffectsContext'

/** Footer switch for the Scoop Chef mascot. */
export default function ChefToggle() {
  const { chef, toggleChef } = useEffects()
  return (
    <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={chef} onClick={toggleChef}>
      Scoop Chef mascot <span className="state-pill" aria-hidden="true">{chef ? 'On' : 'Off'}</span>
    </button>
  )
}
