import { useT } from '@/shared/context/LanguageContext'

/** English / Hindi switch. variant="icon" (desktop bar) or "tile" (mobile menu). */
export default function LanguageToggle({ variant = 'icon' }) {
  const { lang, toggle, t } = useT()
  const next = lang === 'en' ? 'हिन्दी' : 'English'
  return (
    <button type="button" className={variant === 'tile' ? 'nav-tile' : 'nav-icon'} onClick={toggle} lang={lang === 'en' ? 'hi' : 'en'}
      aria-label={`${lang === 'en' ? 'हि' : 'EN'}, ${t('nav.language', 'Change language')}: ${next}`} data-tip={next}>
      <span className="swap-icon lang-glyph" aria-hidden="true">{lang === 'en' ? 'हि' : 'EN'}</span>
      {variant === 'tile' && <span className="nav-tile-label">{next}</span>}
    </button>
  )
}
