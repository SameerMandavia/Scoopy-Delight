import { useEffect } from 'react'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'

/** Tells the user when they drop offline / come back, since the app keeps working offline. */
export default function NetworkStatus() {
  const { show } = useToast()
  const { t } = useT()
  useEffect(() => {
    const off = () => show({ message: t('net.off', '📴 You’re offline - saved pages and your cart still work.') })
    const on = () => show({ message: t('net.on', '✅ Back online.') })
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [show, t])
  return null
}
