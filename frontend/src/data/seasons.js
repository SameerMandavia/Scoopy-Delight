/**
 * Registry of every site theme. The admin picks one (or a calendar schedule) in Admin > Themes.
 * Colours live in src/styles/seasons/<id>.css; this file holds everything else that changes per theme.
 *  swatch: 3 preview colours | items/dir: floating particles | words: hero rotating phrases
 *  pill: hero pill text | badge: rotating sticker | chef: mascot bubbles | banner/notfound: optional extras
 */
const classicBadge = { text: 'FRESH • HANDMADE • DAILY •', bg: 'var(--sd-mango)', fg: '#3a2a4d', emoji: '🍦' }
const base = (o) => ({ items: null, dir: 'fall', words: ['scoop of joy', 'mango magic', 'mint-chip bliss', 'kulfi cravings', 'scoop of joy'], pill: 'Fresh scoops, daily', badge: classicBadge, chef: null, ...o })
const W = (a, b, c) => ['scoop of joy', a, b, c, 'scoop of joy']
const badge = (text, bg, emoji) => ({ text, bg, fg: '#fff', emoji })

export const SEASONS = [
  base({ id: 'classic', label: 'Classic', emoji: '🍨', greeting: 'Classic Scoopy colours', swatch: ['#cc3266', '#ffc83d', '#8e7cf0'] }),
  base({ id: 'summer', label: 'Summer', emoji: '☀️', greeting: 'Summer splash', swatch: ['#ff9a5c', '#ffd23d', '#5fd6d0'], items: ['🫧', '☀️', '🍉', '🫧', '🌴', '🍋'], dir: 'rise',
    words: W('summer splash', 'mango season', 'chill out', 1), pill: '☀️ Summer is here! Cool down with a scoop' }),
  base({ id: 'diwali', label: 'Diwali', emoji: '🪔', greeting: 'Festive Diwali glow', swatch: ['#ff8a3d', '#ffc21a', '#c06ae0'], items: ['✨', '🪔', '✨', '🎇', '✨', '🪔'],
    words: W('festive glow', 'sweet Diwali', 'diya delight', 1), pill: '🪔 Happy Diwali! Sweet scoops, bright nights', badge: badge('FRESH • FESTIVE • DAILY •', '#b34700', '🪔') }),
  base({ id: 'rainy', label: 'Rainy', emoji: '🌧️', greeting: 'Cosy monsoon vibes', swatch: ['#2f8fb5', '#f2b84b', '#5c7fb8'], items: ['💧', '☔', '💧', '🍃', '💧', '🌈', '💧', '🍄'],
    words: ['scoop of joy', 'monsoon magic', 'rainy-day bliss', 'cosy cravings', 'scoop of joy'], pill: '🌧️ Rainy day? Treat yourself to a scoop',
    badge: badge('FRESH • COSY • DAILY •', '#2f7f9c', '☔'), chef: { add: 'Splash! Added to your cart! ☔', order: 'Order placed! Stay cosy! 🌧️' } }),
  base({ id: 'christmas', label: 'Christmas', emoji: '🎄', greeting: 'Merry Christmas', swatch: ['#c8283c', '#1f6b4a', '#f6c443'], items: ['❄️', '❄️', '🎄', '❄️', '⭐', '🎁', '❄️', '🍬'],
    words: ['scoop of joy', 'Christmas magic', 'festive cheer', 'winter wonderland', 'scoop of joy'], pill: '🎄 Merry Christmas! Festive scoops, daily',
    badge: badge('FRESH • FESTIVE • DAILY •', '#c8283c', '🎅'), chef: { add: 'Ho ho ho! Added to your cart! 🎅', order: 'Merry Christmas! Order placed! 🎄' } }),
  base({ id: 'winter', label: 'Winter', emoji: '❄️', greeting: 'Cosy winter', swatch: ['#2e6aa8', '#bcd9f2', '#f2c14e'], items: ['❄️', '☕', '🧣', '❄️', '🧤', '✨'],
    words: W('winter warmth', 'cosy cravings', 'hot-fudge heaven', 1), pill: '❄️ Winter treats: warm hearts, cold scoops', badge: badge('FRESH • COSY • DAILY •', '#3a6ea5', '☃️'),
    chef: { add: 'Brrr-illiant choice! Added! ☃️', order: 'Order placed! Stay warm! ❄️' } }),
  base({ id: 'holi', label: 'Holi', emoji: '🎨', greeting: 'Happy Holi', swatch: ['#b0246b', '#ffd43b', '#3fc380'], items: ['🟣', '🟡', '🟢', '🩷', '🟠', '🔵'],
    words: W('colourful fun', 'Holi hai!', 'rainbow scoops', 1), pill: '🎨 Happy Holi! Colourful scoops, daily', badge: badge('FRESH • COLOURFUL • DAILY •', '#a81f62', '🎨'),
    chef: { add: 'Holi hai! Added to your cart! 🎨', order: 'Happy Holi! Order placed! 🎉' },
    banner: { head: '🎨 Happy Holi!', text: 'Splash some colour on your day with a rainbow scoop' }, notfound: { title: '404 - Lost in the colours', text: 'This page got covered in gulal. Let us take you back to the colourful flavours.' } }),
  base({ id: 'pongal', label: 'Pongal / Sankranti', emoji: '🪁', greeting: 'Happy Pongal and Sankranti', swatch: ['#8a5a00', '#e8a317', '#86b83c'], items: ['🪁', '🌾', '🪁', '🌽', '🎋', '🪁'], dir: 'rise',
    words: W('harvest joy', 'Pongal sweetness', 'kite-flying fun', 1), pill: '🪁 Happy Pongal & Sankranti!', badge: badge('FRESH • HARVEST • DAILY •', '#7a5200', '🪁'),
    chef: { add: 'Pongalo Pongal! Added! 🌾', order: 'Happy Sankranti! Order placed! 🪁' } }),
  base({ id: 'navratri', label: 'Navratri', emoji: '💃', greeting: 'Happy Navratri', swatch: ['#c2185b', '#f7a21b', '#ffcf33'], items: ['💃', '✨', '🪔', '🌸', '✨', '🥁'],
    words: W('garba nights', 'dance and scoop', 'nine nights of joy', 1), pill: '💃 Happy Navratri! Dance, scoop, repeat', badge: badge('FRESH • GARBA • DAILY •', '#c2185b', '💃'),
    chef: { add: 'Garba time! Added to your cart! 💃', order: 'Happy Navratri! Order placed! 🪔' },
    banner: { head: '💃 Happy Navratri!', text: 'Nine nights of dancing deserve a cool, sweet scoop' }, notfound: { title: '404 - Lost in the garba', text: 'This page danced away. Let us take you back to the festive flavours.' } }),
  base({ id: 'ganesh', label: 'Ganesh Chaturthi', emoji: '🐘', greeting: 'Ganpati Bappa Morya', swatch: ['#b34700', '#f4a100', '#7cb342'], items: ['🌺', '🐘', '🌼', '🪔', '🌺', '🥥'], dir: 'rise',
    words: W('Bappa blessings', 'modak magic', 'festive sweetness', 1), pill: '🐘 Ganpati Bappa Morya! Sweet scoops', badge: badge('FRESH • BLESSED • DAILY •', '#b34700', '🐘'),
    chef: { add: 'Ganpati Bappa Morya! Added! 🐘', order: 'Order placed! Blessings! 🌺' } }),
  base({ id: 'raksha', label: 'Raksha Bandhan', emoji: '🧵', greeting: 'Happy Raksha Bandhan', swatch: ['#b8325f', '#e8b84a', '#ec7da0'], items: ['🧵', '💖', '🌸', '🎁', '💖', '✨'],
    words: W('sibling sweetness', 'rakhi love', 'sweeten the bond', 1), pill: '🧵 Happy Raksha Bandhan! Sweeten the bond', badge: badge('FRESH • LOVING • DAILY •', '#b8325f', '🧵'),
    chef: { add: 'Sweet gift! Added to your cart! 🎁', order: 'Happy Rakhi! Order placed! 💖' } }),
  base({ id: 'eid', label: 'Eid', emoji: '🌙', greeting: 'Eid Mubarak', swatch: ['#0b6b49', '#e0b84a', '#5cc2a0'], items: ['🌙', '⭐', '✨', '🕌', '⭐', '🌙'],
    words: W('Eid joy', 'sweet Eid', 'festive feasts', 1), pill: '🌙 Eid Mubarak! Sweet scoops to share', badge: badge('FRESH • FESTIVE • DAILY •', '#0b6b49', '🌙'),
    chef: { add: 'Eid Mubarak! Added to your cart! 🌙', order: 'Eid Mubarak! Order placed! ⭐' } }),
  base({ id: 'tricolour', label: 'Republic / Independence Day', emoji: '🕊️', greeting: 'Jai Hind', swatch: ['#ff9933', '#ffffff', '#138808'], items: ['🕊️', '🪁', '✨', '🎆', '🪁', '✨'], dir: 'rise',
    words: W('desi delight', 'tricolour treats', 'proudly Indian', 1), pill: '🕊️ Jai Hind! Saffron, white & green scoops', badge: badge('FRESH • DESI • DAILY •', '#0f6f06', '🕊️'),
    chef: { add: 'Jai Hind! Added to your cart! 🕊️', order: 'Jai Hind! Order placed! 🕊️' } }),
]

export const SEASON_IDS = SEASONS.map((s) => s.id)
export const getSeason = (id) => SEASONS.find((s) => s.id === id) ?? SEASONS[0]
