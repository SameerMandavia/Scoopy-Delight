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

export const DELIVERY_FEE = 49
export const FREE_DELIVERY_ABOVE = 499
export const COUPONS = {
  SCOOP10: { percent: 10, label: '10% off your items' },
  RAIN10: { percent: 10, label: 'Rainy-day offer: 10% off your items' },
  XMAS10: { percent: 10, label: 'Christmas offer: 10% off your items' },
}
export const MAX_QTY = 10
export const STORAGE_KEY = 'scoopy-delight:cart:v1'

export const HOURS = [
  ['Monday – Friday', '11:00 AM – 10:00 PM'],
  ['Saturday', '10:00 AM – 11:30 PM'],
  ['Sunday', '10:00 AM – 11:00 PM'],
]
