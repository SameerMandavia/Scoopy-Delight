import Field, { fieldProps } from '@/shared/ui/Field'
import { useT } from '@/shared/context/LanguageContext'

export const GIFT_MAX = 200

/** Who sends the gift, and the words for the card. The delivery fields above belong to the friend. */
export default function GiftFields({ values, errors, onChange }) {
  const { t } = useT()
  const props = (name) => fieldProps(name, values, errors, onChange)
  return (
    <fieldset className="gift-box mb-3">
      <legend className="h6">{t('gift.you', 'About you')}</legend>
      <Field id="giftFrom" label={t('gift.from', 'Your name (on the card)')} error={errors.giftFrom}><input {...props('giftFrom')} maxLength={80} autoComplete="name" /></Field>
      <Field id="giftPhone" label={t('gift.phone', 'Your mobile number')} error={errors.giftPhone} hint={t('gift.phoneHint', 'We call you about payment or questions, so it stays a surprise.')}><input {...props('giftPhone')} aria-describedby={errors.giftPhone ? 'giftPhone-err' : 'giftPhone-hint'} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" /></Field>
      <Field id="giftMessage" label={t('gift.message', 'Message on the card (optional)')} hint={t('gift.left', '{n} characters left', { n: GIFT_MAX - values.giftMessage.length })}><textarea {...props('giftMessage')} aria-describedby="giftMessage-hint" rows={2} maxLength={GIFT_MAX} placeholder={t('gift.example', 'Happy birthday! Enjoy your scoops.')} /></Field>
    </fieldset>
  )
}
