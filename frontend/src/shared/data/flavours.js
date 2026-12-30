import { learnHindi } from './hiText'

const img = (slug) => `/images/${slug}.svg`

const COLORS = {
  'vanilla-bean': '#f6dfa4', 'strawberry-swirl': '#ff8fb1', 'chocolate-fudge': '#7b4a34', 'mint-chip': '#7fdcb5',
  'mango-sorbet': '#ffc83d', 'blueberry-bliss': '#8e7cf0', 'pistachio-dream': '#a8cf6b', 'butterscotch-crunch': '#e8a24a',
  'cookies-and-cream': '#8a8a9a', 'salted-caramel': '#c9803a', 'coconut-cloud': '#e9e0cf', 'black-currant': '#7a3b8f',
  'rose-kulfi': '#f06292', 'kesar-pista-kulfi': '#f2b632',
}

// Must match the real recipes: people with allergies rely on it. The server has its own copy (vegan, eggless, nut_free in table flavours).
const VEGAN = ['mango-sorbet', 'coconut-cloud']
const NOT_EGGLESS = ['vanilla-bean', 'butterscotch-crunch']
const HAS_NUTS = ['pistachio-dream', 'butterscotch-crunch', 'kesar-pista-kulfi']

const make = (slug, name, category, price, description, bestseller = false) => ({
  id: slug,
  name,
  category,
  price,
  rating: 0, // both come from the server: only customers' reviews count
  reviews: 0,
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
  make('vanilla-bean', 'Vanilla Bean', 'Classic', 99, 'Madagascan vanilla bean in a silky, slow-churned custard base.', true),
  make('strawberry-swirl', 'Strawberry Swirl', 'Fruity', 109, 'Fresh strawberry ribbons folded through sweet cream.', true),
  make('chocolate-fudge', 'Chocolate Fudge', 'Chocolate', 119, 'Dark cocoa ice cream with thick, gooey fudge swirls.', true),
  make('mint-chip', 'Mint Chip', 'Classic', 109, 'Cool mint cream studded with crunchy dark chocolate chips.'),
  make('mango-sorbet', 'Mango Sorbet', 'Fruity', 99, 'Alphonso mango pulp, nothing else. Dairy-free and sunny.', true),
  make('blueberry-bliss', 'Blueberry Bliss', 'Fruity', 129, 'Wild blueberry compote blended into tangy yoghurt cream.'),
  make('pistachio-dream', 'Pistachio Dream', 'Nutty', 139, 'Roasted pistachios ground fresh for a nutty, earthy scoop.'),
  make('butterscotch-crunch', 'Butterscotch Crunch', 'Nutty', 119, 'Buttery caramel cream with crunchy praline brittle.'),
  make('cookies-and-cream', 'Cookies & Cream', 'Chocolate', 119, 'Chunks of chocolate sandwich cookies in vanilla cream.', true),
  make('salted-caramel', 'Salted Caramel', 'Classic', 129, 'Burnt-sugar caramel with a pinch of sea salt.', true),
  make('coconut-cloud', 'Coconut Cloud', 'Classic', 109, 'Tender coconut cream with toasted coconut flakes.'),
  make('black-currant', 'Black Currant', 'Fruity', 119, 'Tart and jammy black currant with a purple swirl.'),
  make('rose-kulfi', 'Rose Kulfi', 'Kulfi', 129, 'Slow-simmered milk kulfi perfumed with rose petals.'),
  make('kesar-pista-kulfi', 'Kesar Pista Kulfi', 'Kulfi', 139, 'Saffron-infused kulfi loaded with chopped pistachios.'),
]

// The list above is the offline menu. The server's prices and stock are copied onto it (and remembered for next time).
const CATALOG_KEY = 'scoopy-delight:catalog:v2'
export const DEFAULT_STOCK = 40
export const LOW_STOCK = 10
FLAVOURS.forEach((f) => Object.assign(f, { defaultPrice: f.price, stock: DEFAULT_STOCK, soldOut: false }))

/** Also the flavours that were taken off the menu: old orders and favourites still need their names. FLAVOURS is what customers can choose from. */
const ALL = [...FLAVOURS]
export const allFlavours = () => ALL

const LIVE = ['name', 'nameHi', 'category', 'description', 'descriptionHi', 'price', 'defaultPrice', 'stock', 'soldOut', 'bestseller', 'rating', 'reviews', 'color', 'image', 'vegan', 'eggless', 'nutFree', 'hidden']
/** Updates both lists in place; returns true when something actually changed. */
export const applyServerCatalog = (list) => {
  let changed = false
  list.forEach((s) => {
    let f = ALL.find((x) => x.id === s.id)
    if (!f) {
      if (!s.id || !s.name || !(s.price > 0)) return
      f = { id: s.id }
      ALL.push(f) // the server gives new flavours the last place too
    }
    // off the menu = nobody can buy it: a cart or an old order that has it says "sold out"
    LIVE.forEach((k) => { const v = k === 'soldOut' ? !!(s.soldOut || s.hidden) : s[k]; if (v !== undefined && f[k] !== v) { f[k] = v; changed = true } })
    learnHindi(f.name, f.nameHi)
    learnHindi(f.description, f.descriptionHi)
  })
  if (changed) {
    FLAVOURS.splice(0, FLAVOURS.length, ...ALL.filter((f) => !f.hidden))
    try { localStorage.setItem(CATALOG_KEY, JSON.stringify(ALL)) } catch { /* ignore */ }
  }
  return changed
}
try { applyServerCatalog(JSON.parse(localStorage.getItem(CATALOG_KEY)) ?? []) } catch { /* bad cache: use the built-in menu */ }
export const getPriceRange = () => { const p = FLAVOURS.map((f) => f.price); return !p.length ? [0, 0] : [Math.min(...p), Math.max(...p)] }

/** Also finds a flavour that is off the menu (`hidden`). */
export const getFlavour = (id) => ALL.find((f) => f.id === id)
