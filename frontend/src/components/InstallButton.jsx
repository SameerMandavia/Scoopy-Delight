import { useEffect, useState } from 'react'
import { FaDownload } from 'react-icons/fa'
import { useT } from '@/shared/context/LanguageContext'

/** Shows only when the browser says the app can be installed (beforeinstallprompt). */
export default function InstallButton() {
  const { t } = useT()
  const [deferred, setDeferred] = useState(null)

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setDeferred(e) }
    const onInstalled = () => setDeferred(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!deferred) return null
  const install = async () => {
    deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
  }
  return (
    <button type="button" className="btn btn-light btn-sm mt-3" onClick={install}>
      <FaDownload aria-hidden="true" /> {t('footer.install', 'Install the app')}
    </button>
  )
}
