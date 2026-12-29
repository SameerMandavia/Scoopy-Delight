export const SIZES = [
  { id: 'small', label: 'Small', extra: 0, volume: '1 scoop', scoops: 1 },
  { id: 'medium', label: 'Medium', extra: 40, volume: '2 scoops', scoops: 2 },
  { id: 'large', label: 'Large', extra: 80, volume: '3 scoops', scoops: 3 },
]

export const TOPPINGS = [
  { id: 'sprinkles', label: 'Rainbow Sprinkles', price: 20 },
  { id: 'choco-chips', label: 'Choco Chips', price: 20 },
  { id: 'nuts', label: 'Crushed Nuts', price: 20 },
  { id: 'caramel', label: 'Caramel Drizzle', price: 20 },
  { id: 'cream', label: 'Whipped Cream', price: 20 },
  { id: 'cherry', label: 'Cherry on Top', price: 20 },
]

/** What a sundae from the builder is served in; same price. */
export const VESSELS = [
  { id: 'cone', label: 'Waffle cone', emoji: '🍦' },
  { id: 'cup', label: 'Paper cup', emoji: '🍨' },
]

export const DELIVERY_FEE = 49
export const FREE_DELIVERY_ABOVE = 499
export const MAX_QTY = 10
export const STORAGE_KEY = 'scoopy-delight:cart:v1'

/** The shop's real contact details. Anything left empty is not shown. */
export const SHOP = {
  address: '',   // e.g. '12 Rose Lane, Indiranagar, Bengaluru 560038'
  phone: '',     // with country code, e.g. '+91 98765 43210'
  email: '',
  instagram: '', // full links, e.g. 'https://instagram.com/yourshop'
  facebook: '',
  x: '',
}

export const HOURS = [
  ['Monday – Friday', '11:00 AM – 10:00 PM'],
  ['Saturday', '10:00 AM – 11:30 PM'],
  ['Sunday', '10:00 AM – 11:00 PM'],
]
