import { useEffects } from '../context/EffectsContext'

/** "Reduce animations" switch. variant: 'skip' (first Tab stops), 'footer', 'row' (mobile menu). */
export default function MotionToggle({ variant = 'footer' }) {
  const { reduceMotion, systemReduce, toggleMotion } = useEffects()
  const cls = { skip: 'skip-link motion-skip', footer: 'btn btn-sm btn-outline-light', row: 'btn btn-sm btn-outline-scoop w-100 mt-2' }[variant]
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={reduceMotion}
      disabled={systemReduce}
      title={systemReduce ? 'Your device is already set to reduce motion' : undefined}
      onClick={toggleMotion}
    >
      Reduce animations{' '}
      {variant !== 'skip' && <span className="state-pill" aria-hidden="true">{reduceMotion ? 'On' : 'Off'}</span>}
    </button>
  )
}
