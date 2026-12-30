import { useT } from '@/shared/context/LanguageContext'
import { useEffects } from '@/shared/context/EffectsContext'

/** "Reduce animations" switch. variant: 'skip' (first Tab stops), 'footer', 'row' (mobile menu). */
export default function MotionToggle({ variant = 'footer' }) {
  const { t } = useT()
  const { reduceMotion, systemReduce, toggleMotion } = useEffects()
  const cls = { skip: 'skip-link motion-skip', footer: 'btn btn-sm btn-outline-light', row: 'btn btn-sm btn-outline-scoop w-100 mt-2' }[variant]
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={reduceMotion}
      disabled={systemReduce}
      title={systemReduce ? t('motion.system', 'Your device is already set to reduce motion') : undefined}
      onClick={toggleMotion}
    >
      {t('motion.less', 'Reduce animations')}{' '}
      {variant !== 'skip' && <span className="state-pill" aria-hidden="true">{reduceMotion ? t('on', 'On') : t('off', 'Off')}</span>}
    </button>
  )
}
