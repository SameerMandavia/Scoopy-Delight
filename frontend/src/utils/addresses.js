/** What a phone or PIN box may contain while typing. */
export const cleanField = (name, value) => (name === 'phone' || name === 'giftPhone' || name === 'pin' ? value.replace(/\D/g, '') : value)

/** Saved address (server) -> form values, and back. */
export const toValues = (a) => ({ name: a.customerName, phone: a.phone, address: a.address, pin: a.pin })
export const toAddress = (values, label, isDefault) => ({
  label: label.trim(), customerName: values.name.trim(), phone: values.phone, address: values.address.trim(), pin: values.pin, isDefault,
})
