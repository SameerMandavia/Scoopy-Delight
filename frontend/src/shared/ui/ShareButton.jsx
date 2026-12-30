import { FaWhatsapp } from 'react-icons/fa'
import { useT } from '../context/LanguageContext'

/** Opens WhatsApp with a ready message; the customer picks the friend there. `path` is a page of this shop. */
export default function ShareButton({ text, path, className = '' }) {
  const { t } = useT()
  const href = `https://wa.me/?text=${encodeURIComponent(`${text} ${window.location.origin}${path}`)}`
  return <a className={`btn btn-outline-scoop share-btn ${className}`} href={href} target="_blank" rel="noopener noreferrer"><FaWhatsapp aria-hidden="true" /> {t('share.wa', 'Share on WhatsApp')}<span className="visually-hidden"> {t('share.newTab', '(opens in a new tab)')}</span></a>
}
