import { FaCheck } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'

const STEPS = [['steps.cart', 'Cart'], ['steps.details', 'Details'], ['steps.done', 'Confirmed']]

/** current: 1 = cart, 2 = details, 3 = confirmed. Earlier steps show a tick. */
export default function CheckoutSteps({ current }) {
  const { t } = useT()
  return (
    <ol className="co-steps list-unstyled" aria-label={t('steps.label', 'Checkout progress')}>
      {STEPS.map(([k, label], i) => {
        const n = i + 1
        const state = n < current || current === 3 ? 'done' : n === current ? 'current' : ''
        return (
          <li key={label} className={state} aria-current={n === current ? 'step' : undefined}>
            <span className="dot" aria-hidden="true">{state === 'done' ? <FaCheck /> : n}</span>
            <span className="lbl">{t(k, label)}<span className="visually-hidden">{state === 'done' ? t('steps.isDone', ' (complete)') : n === current ? t('steps.isNow', ' (current step)') : t('steps.isNext', ' (upcoming)')}</span></span>
          </li>
        )
      })}
    </ol>
  )
}
