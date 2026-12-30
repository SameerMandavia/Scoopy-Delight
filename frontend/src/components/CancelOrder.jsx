import { useEffect, useRef, useState } from 'react'
import { useCatalog } from '@/shared/context/CatalogContext'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'
import { errorText } from '@/shared/utils/api'
import { cancelOrder } from '../utils/orders'

/** For the person who ordered, until the shop starts. Asks once more before it cancels. */
export default function CancelOrder({ code, onDone }) {
  const { t, tr } = useT()
  const { show } = useToast()
  const { refresh } = useCatalog()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const keep = useRef(null), open = useRef(null), was = useRef(false)
  useEffect(() => { if (asking) { keep.current?.focus(); keep.current?.closest('.panel').scrollIntoView({ block: 'center' }) } else if (was.current) open.current?.focus(); was.current = asking }, [asking])

  const cancel = async () => {
    setBusy(true)
    try {
      await cancelOrder(code)
      refresh() // the scoops are back on sale
      window.scrollTo({ top: 0, behavior: 'instant' }) // the page gets short: show the answer, not the footer
    } catch (e) {
      show({ message: errorText(e, tr) }) // most likely the shop has just started
      setBusy(false)
      setAsking(false)
    }
    onDone()
  }
  if (!asking) {
    return (
      <div className="mt-4">
        <button ref={open} type="button" className="btn btn-outline-scoop btn-cancel" onClick={() => setAsking(true)}>{t('cancel.open', 'Cancel order')}</button>
        <p className="small text-soft mt-2 mb-0">{t('cancel.until', 'You can cancel until we start scooping.')}</p>
      </div>
    )
  }
  return (
    <div className="panel mt-4" role="group" aria-labelledby="cancel-q">
      <p id="cancel-q" className="fw-semibold mb-3">{t('cancel.sure', 'Cancel this order? You cannot undo this.')}</p>
      <div className="d-flex gap-2 flex-wrap">
        <button ref={keep} type="button" className="btn btn-outline-scoop" disabled={busy} onClick={() => setAsking(false)}>{t('cancel.keep', 'Keep my order')}</button>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={cancel}>{t('cancel.yes', 'Yes, cancel it')}</button>
      </div>
    </div>
  )
}
