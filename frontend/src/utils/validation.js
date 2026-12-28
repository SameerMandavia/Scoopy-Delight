export const validateCheckout = (v) => {
  const e = {}
  if (!v.name.trim()) e.name = 'Please enter your name.'
  else if (v.name.trim().length < 2) e.name = 'Name must be at least 2 characters.'
  if (!v.phone.trim()) e.phone = 'Please enter your mobile number.'
  else if (!/^[6-9]\d{9}$/.test(v.phone.trim())) e.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6-9).'
  if (!v.address.trim()) e.address = 'Please enter your delivery address.'
  else if (v.address.trim().length < 10) e.address = 'Address looks too short - add house, street and area.'
  if (!v.pin.trim()) e.pin = 'Please enter your PIN code.'
  else if (!/^[1-9]\d{5}$/.test(v.pin.trim())) e.pin = 'Enter a valid 6-digit PIN code.'
  return e
}

/** The sender of a gift: the same rules as for the person who gets it. */
export const validateGift = (v) => {
  const { name, phone } = validateCheckout({ name: v.giftFrom, phone: v.giftPhone, address: '', pin: '' })
  return { ...(name && { giftFrom: name }), ...(phone && { giftPhone: phone }) }
}

export const validateContact = (v) => {
  const e = {}
  if (!v.name.trim()) e.name = 'Please enter your name.'
  if (!v.email.trim()) e.email = 'Please enter your email.'
  else if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Enter a valid email address.'
  if (!v.message.trim()) e.message = 'Please write a message.'
  else if (v.message.trim().length < 10) e.message = 'Message must be at least 10 characters.'
  return e
}
