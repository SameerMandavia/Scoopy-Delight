import { useT } from '@/shared/context/LanguageContext'
import { useEffects } from '@/shared/context/EffectsContext'

/** Footer switch for the Scoop Chef mascot. */
export default function ChefToggle() {
  const { t } = useT()
  const { chef, toggleChef } = useEffects()
  return (
    <button type="button" className="btn btn-sm btn-outline-light" aria-pressed={chef} onClick={toggleChef}>
      {t('footer.chef', 'Scoop Chef mascot')} <span className="state-pill" aria-hidden="true">{chef ? t('on', 'On') : t('off', 'Off')}</span>
    </button>
  )
}
