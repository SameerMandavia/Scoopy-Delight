import { useState } from 'react'
import { byDay, slotTime } from '@/shared/utils/slots'
import { useT } from '@/shared/context/LanguageContext'

/** "Now" or a one-hour slot. value: null = now, '' = later but not picked yet, otherwise the slot's start. */
export default function DeliveryTime({ slots, openNow, value, onChange, error }) {
  const { t, locale } = useT()
  const days = byDay(slots)
  const names = { today: t('slot.today', 'Today'), tomorrow: t('slot.tomorrow', 'Tomorrow') }
  const later = value !== null
  const [day, setDay] = useState(null) // null = not chosen: the first day with times
  const shown = day && days[day].length ? day : days.today.length ? 'today' : 'tomorrow'
  const wait = !slots.length
  return (
    <fieldset className="mb-3">
      <legend className="form-label fw-semibold fs-6">{t('slot.when', 'When should we deliver?')}</legend>
      <div className="d-grid gap-2">
        <label className="opt opt-lines"><input type="radio" name="when" checked={!later} disabled={!openNow} onChange={() => onChange(null)} /><span><strong>{t('slot.now', 'Now')}</strong><br />{openNow ? t('slot.nowText', 'In about 30 minutes') : t('slot.closed', 'The shop is closed right now')}</span></label>
        <label className="opt opt-lines"><input type="radio" name="when" checked={later} disabled={wait} onChange={() => onChange('')} /><strong>{t('slot.later', 'Pick a time')}</strong></label>
      </div>
      {later && !wait && (
        <div className="mt-3">
          <div className="d-flex gap-2 mb-3" role="group" aria-label={t('slot.day', 'Day')}>
            {Object.keys(days).filter((d) => days[d].length).map((d) => <button key={d} type="button" className="chip" aria-pressed={shown === d} onClick={() => { setDay(d); onChange('') }}>{names[d]}</button>)}
          </div>
          <div className="slot-grid" role="radiogroup" aria-label={names[shown]} aria-describedby={error ? 'slot-err' : undefined}>
            {days[shown].map((s) => (
              <label key={s.start} className="opt slot"><input type="radio" className="visually-hidden" name="slot" checked={value === s.start} disabled={s.left === 0} onChange={() => onChange(s.start)} />
                <span>{slotTime(s.start, locale)}{s.left <= 2 && <small>{s.left === 0 ? t('slot.full', 'Full') : t('slot.left', '{n} left', { n: s.left })}</small>}</span></label>
            ))}
          </div>
          {error && <span id="slot-err" className="invalid-msg" role="alert">{error}</span>}
        </div>
      )}
    </fieldset>
  )
}
