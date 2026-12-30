import { SIZES, TOPPINGS, VESSELS } from '@/shared/data/config'
import { useT } from '@/shared/context/LanguageContext'
import { formatINR } from '@/shared/utils/pricing'

export function SizePicker({ legend, value, onChange }) {
  const { t } = useT()
  return (
    <fieldset className="mb-4">
      <legend className="pick-title">{legend}</legend>
      <div className="size-row">
        {SIZES.map((s) => (
          <label key={s.id} className="opt">
            <input type="radio" name="size" className="visually-hidden" checked={value === s.id} onChange={() => onChange(s.id)} />
            <strong>{t(`size.${s.id}`, s.label)}</strong>
            <span>{t(`vol.${s.scoops}`, s.volume)}</span>
            <span className="fw-semibold">{s.extra ? `+${formatINR(s.extra)}` : t('size.base', 'Base price')}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function VesselPicker({ legend, value, onChange }) {
  const { tr } = useT()
  return (
    <fieldset className="mb-4">
      <legend className="pick-title">{legend}</legend>
      <div className="d-flex flex-wrap gap-2">
        {VESSELS.map((v) => (
          <label key={v.id} className="flav-chip">
            <input type="radio" name="vessel" className="visually-hidden" checked={value === v.id} onChange={() => onChange(v.id)} />
            <span aria-hidden="true">{v.emoji}</span> {tr(v.label)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function ToppingPicker({ legend, value, onChange }) {
  const { t, tr } = useT()
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  return (
    <fieldset className="mb-4">
      <legend className="pick-title">{legend} <span className="fw-normal text-soft fs-6">{t('pd.each', '₹{n} each', { n: TOPPINGS[0].price })}</span></legend>
      <div className="d-flex flex-wrap gap-2">
        {TOPPINGS.map((x) => (
          <label key={x.id} className="flav-chip">
            <input type="checkbox" className="visually-hidden" checked={value.includes(x.id)} onChange={() => toggle(x.id)} />
            {tr(x.label)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
