import { Link } from 'react-router-dom'
import { Container } from 'react-bootstrap'
import { useSeason } from '../context/SeasonContext'
import useOffer from '../hooks/useOffer'
import { useToast } from '../context/ToastContext'

const CODE = 'XMAS10'
const daysToChristmas = () => {
  const now = new Date(); const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  let xmas = new Date(now.getFullYear(), 11, 25)
  if (today > xmas) xmas = new Date(now.getFullYear() + 1, 11, 25)
  return Math.round((xmas - today) / 86400000)
}

/** Christmas countdown with a copyable coupon code. Only shown in the Christmas theme. */
export default function XmasBanner() {
  const { season } = useSeason()
  const { show } = useToast()
  const offer = useOffer(season === 'christmas' ? CODE : null)
  if (season !== 'christmas') return null
  const d = daysToChristmas()
  const headline = d === 0 ? 'Merry Christmas! 🎅 Treat yourself today' : d === 1 ? 'Christmas is tomorrow! 🎄' : `🎄 ${d} days to Christmas`
  const copy = async () => {
    try { await navigator.clipboard.writeText(CODE); show({ message: `Code ${CODE} copied. Apply it in your cart.` }) }
    catch { show({ message: `Use code ${CODE} in your cart for ${offer.percent}% off.` }) }
  }
  return (
    <section className="xmas-banner" aria-label="Christmas offer">
      <Container className="d-flex flex-wrap align-items-center justify-content-center gap-2 gap-md-4 text-center">
        <strong className="xmas-head">{headline}</strong>
        {offer && <span>Festive offer: {offer.percent}% off with code</span>}
        {offer && <button type="button" className="xmas-code" onClick={copy} aria-label={`Copy coupon code ${CODE}`}>{CODE}</button>}
        <Link to="/menu" className="xmas-link">Order now</Link>
      </Container>
    </section>
  )
}
