import { Container } from 'react-bootstrap'
import EmptyState from '../components/EmptyState'
import { useT } from '../context/LanguageContext'
import { useSeason } from '../context/SeasonContext'
import { getSeason } from '../data/seasons'

const BY_SEASON = {
  christmas: { art: 'notfoundxmas', title: '404 - Ho ho... where did it go?', text: 'Even Santa could not find this page. Let us get you back to the festive flavours.' },
  rainy: { art: 'notfoundrainy', title: '404 - Washed away by the rain', text: 'This page got caught in the monsoon. Let us take you somewhere dry and delicious.', key: 'rain.404' },
}
const DEFAULT = { art: 'notfound', title: '404 - Page not found', text: 'This page melted away before we could serve it.' }

export default function NotFound({ message }) {
  const { season } = useSeason()
  const { t } = useT()
  const nf = getSeason(season).notfound
  const v0 = BY_SEASON[season] ?? (nf ? { ...DEFAULT, ...nf, key: `fest.${season}.404` } : DEFAULT)
  const v = v0.key ? { ...v0, title: t(`${v0.key}.title`, v0.title), text: t(`${v0.key}.text`, v0.text) } : v0
  return (
    <Container className="py-5">
      <EmptyState as="h1" art={v.art} title={v.title} text={message ?? v.text} actionLabel="Back to home" to="/" />
    </Container>
  )
}
