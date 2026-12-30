import { Link } from 'react-router-dom'
import { useT } from '@/shared/context/LanguageContext'
import { getFlavour } from '@/shared/data/flavours'
import { changeLink } from '@/features/orders/orders'

/** Under a cart line that the shop cannot make right now: what is wrong and, for a sundae, the way to change it. */
export default function StockNote({ line }) {
  const { t, tr } = useT()
  const { short } = line
  if (!short) return null
  const name = tr(getFlavour(short.id).name)
  return (
    <div className="stock-note">
      <p>{short.left === 0
        ? t('card.soldNow', '{name} is sold out right now.', { name })
        : t('cart.few', 'Only {n} {name} left, but your cart needs {need}.', { n: short.left, name, need: short.need })}</p>
      {line.scoops && <Link to={changeLink(line)} className="btn btn-outline-scoop btn-sm">{t('cart.change', 'Change this sundae')}</Link>}
    </div>
  )
}

/** Next to the checkout button: why it does not work. The box is always there, so screen readers hear the change. */
export function StockStop({ blocked, children }) {
  const { t } = useT()
  return <div role="status">{blocked && <p className="form-problem mt-3 mb-0">{t('cart.blocked', 'Some of your items are not available. Please change or remove them to continue.')}{children}</p>}</div>
}
