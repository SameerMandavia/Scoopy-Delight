const img = (slug) => `/images/${slug}.svg`

const COLORS = {
  'vanilla-bean': '#f6dfa4', 'strawberry-swirl': '#ff8fb1', 'chocolate-fudge': '#7b4a34', 'mint-chip': '#7fdcb5',
  'mango-sorbet': '#ffc83d', 'blueberry-bliss': '#8e7cf0', 'pistachio-dream': '#a8cf6b', 'butterscotch-crunch': '#e8a24a',
  'cookies-and-cream': '#8a8a9a', 'salted-caramel': '#c9803a', 'coconut-cloud': '#e9e0cf', 'black-currant': '#7a3b8f',
  'rose-kulfi': '#f06292', 'kesar-pista-kulfi': '#f2b632',
}

// Illustrative dietary info for this demo - confirm real allergen data before launch.
const VEGAN = ['mango-sorbet', 'coconut-cloud']
const NOT_EGGLESS = ['vanilla-bean', 'butterscotch-crunch']
const HAS_NUTS = ['pistachio-dream', 'butterscotch-crunch', 'kesar-pista-kulfi']

const make = (slug, name, category, price, rating, reviews, description, bestseller = false) => ({
  id: slug,
  name,
  category,
  price,
  rating,
  reviews,
  description,
  bestseller,
  image: img(slug),
  color: COLORS[slug],
  vegan: VEGAN.includes(slug),
  eggless: VEGAN.includes(slug) || !NOT_EGGLESS.includes(slug),
  nutFree: !HAS_NUTS.includes(slug),
})

export const DIETS = [
  { id: 'vegan', label: 'Vegan', test: (f) => f.vegan },
  { id: 'eggless', label: 'Eggless', test: (f) => f.eggless },
  { id: 'nutFree', label: 'Nut-free', test: (f) => f.nutFree },
]


export const FLAVOURS = [
  make('vanilla-bean', 'Vanilla Bean', 'Classic', 99, 4.7, 312, 'Madagascan vanilla bean in a silky, slow-churned custard base.', true),
  make('strawberry-swirl', 'Strawberry Swirl', 'Fruity', 109, 4.6, 268, 'Fresh strawberry ribbons folded through sweet cream.', true),
  make('chocolate-fudge', 'Chocolate Fudge', 'Chocolate', 119, 4.8, 401, 'Dark cocoa ice cream with thick, gooey fudge swirls.', true),
  make('mint-chip', 'Mint Chip', 'Classic', 109, 4.4, 187, 'Cool mint cream studded with crunchy dark chocolate chips.'),
  make('mango-sorbet', 'Mango Sorbet', 'Fruity', 99, 4.9, 455, 'Alphonso mango pulp, nothing else. Dairy-free and sunny.', true),
  make('blueberry-bliss', 'Blueberry Bliss', 'Fruity', 129, 4.5, 143, 'Wild blueberry compote blended into tangy yoghurt cream.'),
  make('pistachio-dream', 'Pistachio Dream', 'Nutty', 139, 4.6, 209, 'Roasted pistachios ground fresh for a nutty, earthy scoop.'),
  make('butterscotch-crunch', 'Butterscotch Crunch', 'Nutty', 119, 4.5, 176, 'Buttery caramel cream with crunchy praline brittle.'),
  make('cookies-and-cream', 'Cookies & Cream', 'Chocolate', 119, 4.7, 338, 'Chunks of chocolate sandwich cookies in vanilla cream.', true),
  make('salted-caramel', 'Salted Caramel', 'Classic', 129, 4.8, 372, 'Burnt-sugar caramel with a pinch of sea salt.', true),
  make('coconut-cloud', 'Coconut Cloud', 'Classic', 109, 4.3, 121, 'Tender coconut cream with toasted coconut flakes.'),
  make('black-currant', 'Black Currant', 'Fruity', 119, 4.4, 98, 'Tart and jammy black currant with a purple swirl.'),
  make('rose-kulfi', 'Rose Kulfi', 'Kulfi', 129, 4.5, 154, 'Slow-simmered milk kulfi perfumed with rose petals.'),
  make('kesar-pista-kulfi', 'Kesar Pista Kulfi', 'Kulfi', 139, 4.7, 245, 'Saffron-infused kulfi loaded with chopped pistachios.'),
]

// The list above is the offline menu. The server's prices and stock are copied onto it (and remembered for next time).
const CATALOG_KEY = 'scoopy-delight:catalog:v2'
export const DEFAULT_STOCK = 40
export const LOW_STOCK = 10
FLAVOURS.forEach((f) => Object.assign(f, { defaultPrice: f.price, stock: DEFAULT_STOCK, soldOut: false }))

const LIVE = ['name', 'category', 'description', 'price', 'defaultPrice', 'stock', 'soldOut', 'bestseller', 'rating', 'reviews']
/** Updates the flavour objects in place; returns true when something actually changed. */
export const applyServerCatalog = (list) => {
  let changed = false
  list.forEach((s) => {
    const f = FLAVOURS.find((x) => x.id === s.id)
    if (!f) return
    LIVE.forEach((k) => { if (s[k] !== undefined && f[k] !== s[k]) { f[k] = s[k]; changed = true } })
  })
  if (changed) { try { localStorage.setItem(CATALOG_KEY, JSON.stringify(FLAVOURS)) } catch { /* ignore */ } }
  return changed
}
try { applyServerCatalog(JSON.parse(localStorage.getItem(CATALOG_KEY)) ?? []) } catch { /* bad cache: use the built-in menu */ }
export const defaultPrice = (id) => FLAVOURS.find((f) => f.id === id)?.defaultPrice
export const getPriceRange = () => { const p = FLAVOURS.map((f) => f.price); return [Math.min(...p), Math.max(...p)] }

export const getFlavour = (id) => FLAVOURS.find((f) => f.id === id)
