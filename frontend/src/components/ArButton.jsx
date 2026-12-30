import { useEffect, useState } from 'react'
import { FaCube } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'
import { arKind, openAr } from '../utils/ar'

/** "See it on your table": only there on phones and tablets that can do it. Chrome on an iPhone cannot: it gets a link to `path` for Safari. */
export default function ArButton({ colors, toppings, vessel, path }) {
  const { t } = useT()
  const { show } = useToast()
  const [kind, setKind] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { let live = true; arKind().then((k) => { if (live) setKind(k) }); return () => { live = false } }, [])
  if (!kind) return null

  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + path); show({ message: t('ar.copied', 'Link copied. Now paste it in Safari.') }) }
    catch { show({ message: t('ar.noCopy', 'We could not copy the link. Please open this page in Safari yourself.') }) }
  }
  if (kind === 'safari') return (
    <div className="panel ar-note mt-3">
      <p className="mb-2"><FaCube aria-hidden="true" /> {t('ar.safari', 'Want to see it on your table? On iPhone and iPad this works only in Safari.')}</p>
      <button type="button" className="btn btn-outline-scoop w-100" onClick={copy}>{t('ar.copy', 'Copy link for Safari')}</button>
    </div>
  )

  const open = async () => {
    setBusy(true)
    try {
      await openAr(kind, { colors, toppings, vessel }, {
        find: t('ar.find', 'Move your phone slowly over the table.'),
        move: t('ar.move', 'Tap the table to put your sundae there.'),
        close: t('ar.close', 'Close'),
      })
    } catch { show({ message: t('ar.fail', 'The camera view could not start. Please allow the camera and try again.') }) }
    setBusy(false)
  }
  return (
    <button type="button" className="btn btn-outline-scoop w-100 mt-3" onClick={open} disabled={busy} aria-busy={busy}>
      <FaCube aria-hidden="true" /> {busy ? t('ar.wait', 'Opening…') : t('ar.open', 'See it on your table')}
    </button>
  )
}
