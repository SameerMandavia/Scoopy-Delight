import { AnimatePresence, motion } from 'framer-motion'
import { useT } from '@/shared/context/LanguageContext'
import { useToast } from '@/shared/context/ToastContext'

export default function ToastHost() {
  const { t: text, tr } = useT()
  const { toasts, dismiss, pause, resume } = useToast()
  return (
    <div className="toast-host" role="status" aria-live="polite" aria-atomic="false">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className="sd-toast"
            layout
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            onMouseEnter={() => pause(t.id)}
            onMouseLeave={() => resume(t.id)}
            onFocus={() => pause(t.id)}
            onBlur={() => resume(t.id)}
            onKeyDown={(e) => { if (e.key === 'Escape') dismiss(t.id) }}
          >
            <span className="flex-grow-1">{tr(t.message)}</span>
            {t.actions.map((a) => (
              <button key={a.label} type="button" className="sd-toast-btn" onClick={() => { a.onClick(); dismiss(t.id) }}>
                {a.label}
              </button>
            ))}
            <button type="button" className="sd-toast-close" aria-label={text('toast.close', 'Dismiss notification')} onClick={() => dismiss(t.id)}>×</button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
