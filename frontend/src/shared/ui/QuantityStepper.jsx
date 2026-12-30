import { FaMinus, FaPlus } from 'react-icons/fa'
import { useT } from '../context/LanguageContext'
import { MAX_QTY } from '../data/config'

export default function QuantityStepper({ value, onChange, label, min = 1, max = MAX_QTY }) {
  const { t } = useT()
  const name = label ?? t('pd.qty', 'Quantity')
  return (
    <div className="qty" role="group" aria-label={name}>
      <button type="button" aria-label={t('qty.less', 'Decrease {what}', { what: name.toLowerCase() })} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <FaMinus aria-hidden="true" />
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={t('qty.more', 'Increase {what}', { what: name.toLowerCase() })} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <FaPlus aria-hidden="true" />
      </button>
    </div>
  )
}
