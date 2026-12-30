import { DIETS } from '@/shared/data/flavours'
import { useT } from '@/shared/context/LanguageContext'

export default function DietTags({ flavour, className = '' }) {
  const { t } = useT()
  const tags = DIETS.filter((d) => d.test(flavour))
  return (
    <ul className={`diet-tags list-unstyled d-flex flex-wrap gap-1 mb-0 ${className}`} aria-label={t('diet.info', 'Dietary info')}>
      {tags.map((d) => <li key={d.id}>{t(`diet.${d.id}`, d.label)}</li>)}
      {!flavour.nutFree && <li className="warn">{t('diet.nuts', 'Contains nuts')}</li>}
    </ul>
  )
}
