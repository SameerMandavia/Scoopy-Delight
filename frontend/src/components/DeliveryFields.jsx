import Field, { fieldProps } from '@/shared/ui/Field'
import { useT } from '@/shared/context/LanguageContext'

/** Name, phone, address and PIN: the same four fields at checkout and in saved addresses. */
export default function DeliveryFields({ values, errors, onChange }) {
  const { t } = useT()
  const props = (name) => fieldProps(name, values, errors, onChange)
  return (
    <>
      <Field id="name" label={t('co.name', 'Full name')} error={errors.name}><input {...props('name')} maxLength={80} autoComplete="name" /></Field>
      <Field id="phone" label={t('co.phone', 'Mobile number')} error={errors.phone}><input {...props('phone')} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" placeholder={t('co.phoneHint', '10-digit number')} /></Field>
      <Field id="address" label={t('co.address', 'Delivery address')} error={errors.address}><textarea {...props('address')} rows={3} maxLength={300} autoComplete="street-address" /></Field>
      <Field id="pin" label={t('co.pin', 'PIN code')} error={errors.pin}><input {...props('pin')} inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder={t('co.pinHint', '6-digit PIN')} /></Field>
    </>
  )
}
