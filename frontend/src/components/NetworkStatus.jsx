import { useEffect } from 'react'
import { useToast } from '../context/ToastContext'

/** Tells the user when they drop offline / come back, since the app keeps working offline. */
export default function NetworkStatus() {
  const { show } = useToast()
  useEffect(() => {
    const off = () => show({ message: '📴 You’re offline - saved pages and your cart still work.' })
    const on = () => show({ message: '✅ Back online.' })
    window.addEventListener('offline', off)
    window.addEventListener('online', on)
    return () => { window.removeEventListener('offline', off); window.removeEventListener('online', on) }
  }, [show])
  return null
}
