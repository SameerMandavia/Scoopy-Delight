import { Container } from 'react-bootstrap'
import EmptyState from '@/shared/ui/EmptyState'
import { useT } from '@/shared/context/LanguageContext'
import { useSeason } from '@/shared/context/SeasonContext'
import { getSeason } from '@/shared/data/seasons'

const BY_SEASON = {
  christmas: { art: 'notfoundxmas', title: '404 - Ho ho... where did it go?', text: 'Even Santa could not find this page. Let us get you back to the festive flavours.', key: 'xmas.404' },
  rainy: { art: 'notfoundrainy', title: '404 - Washed away by the rain', text: 'This page got caught in the monsoon. Let us take you somewhere dry and delicious.', key: 'rain.404' },
}
const DEFAULT = { art: 'notfound', title: '404 - Page not found', text: 'This page melted away before we could serve it.', key: 'nf' }

export default function NotFound({ message }) {
  const { season } = useSeason()
  const { t } = useT()
  const nf = getSeason(season).notfound
  const v = BY_SEASON[season] ?? (nf ? { ...DEFAULT, ...nf, key: `fest.${season}.404` } : DEFAULT)
  return (
    <Container className="py-5">
      <EmptyState as="h1" art={v.art} title={t(`${v.key}.title`, v.title)} text={message ?? t(`${v.key}.text`, v.text)} actionLabel={t('nav.back', 'Back to home')} to="/" />
    </Container>
  )
}
