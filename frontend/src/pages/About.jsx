import { Container } from 'react-bootstrap'
import { useT } from '@/shared/context/LanguageContext'
import SafeImage from '@/shared/ui/SafeImage'
import { openingHours } from '@/shared/data/config'
import { FLAVOURS } from '@/shared/data/flavours'

const VALUES = [
  ['real', 'Real ingredients', 'Fresh milk, real fruit, no artificial colours.'],
  ['small', 'Small batches', 'Churned every morning, so every scoop is fresh.'],
  ['family', 'Family recipes', 'They come from home kitchens and a lot of tasting.'],
]

export default function About() {
  const { t, tr } = useT()
  return (
    <>
      <div className="front">
        <Container className="about-top">
          <div>
            <h1 className="front-title">{t('about.title', 'It started with a pot of mango pulp')}</h1>
            <p className="front-lead mb-0">{t('about.lead', 'Scoopy Delight began in 2019 in a small home kitchen. That mango sorbet became the neighbourhood’s favourite summer treat, and it is still on the menu.')}</p>
          </div>
          <SafeImage src="/images/mango-sorbet.svg" alt={t('about.alt', 'Our mango sorbet in a cone')} />
        </Container>
      </div>
      <Container className="block">
        <h2 className="section-title mb-4">{t('about.how', 'How we make our {n} flavours', { n: FLAVOURS.length })}</h2>
        <dl className="values">
          {VALUES.map(([id, name, text]) => <div key={id}><dt>{t(`about.${id}`, name)}</dt><dd>{t(`about.${id}Text`, text)}</dd></div>)}
        </dl>
        <h2 className="section-title mt-5 mb-3">{t('hours.title', 'Opening hours')}</h2>
        <dl className="hours">{openingHours().map(([d, h]) => <div key={d}><dt>{t(`hours.${d}`, d)}</dt><dd>{tr(h)}</dd></div>)}</dl>
      </Container>
    </>
  )
}
