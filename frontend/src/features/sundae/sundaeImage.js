import { getFlavour } from '@/shared/data/flavours'

const R = 72, STEP = 66
const SPOTS = [[-44, -30], [-20, -52], [8, -40], [34, -48], [50, -20], [-54, -6], [-12, -20], [24, -14]]
const SPRINKLES = ['#ffffff', '#ffc83d', '#8e7cf0', '#3fc99a', '#ff5c8a']

/** A small picture of exactly this sundae, for the cart: cone or cup, the colour of every scoop (bottom first) and the toppings. An address for <img src>. */
export function sundaeImage({ scoops, toppings = [], vessel = 'cone' }) {
  const cup = vessel === 'cup', has = (id) => toppings.includes(id), top = -(scoops.length - 1) * STEP
  const cream = has('cream') ? 40 : 0
  const up = top - R - cream - (has('cherry') ? 34 : 0), down = cup ? 142 : 205
  const side = down - up + 50, x = -side / 2, y = up - 25
  const each = (draw) => SPOTS.map(([dx, dy], i) => draw(dx, top + dy, i)).join('')
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${side} ${side}" width="400" height="400">`,
    '<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#e6e0ff"/><stop offset="1" stop-color="#ffd9e6"/></linearGradient></defs>',
    `<rect x="${x}" y="${y}" width="${side}" height="${side}" fill="url(#g)"/>`,
    cup ? '' : '<path d="M-66,20H66L0,205Z" fill="#e4a95a"/><path d="M-50,62H50M-34,108H34M-18,152H18" stroke="#c88838" stroke-width="6"/>',
    ...scoops.map((id, i) => `<circle cy="${-i * STEP}" r="${R}" fill="${getFlavour(id)?.color ?? '#f6dfa4'}"/>`),
    cup ? '<path d="M-82,10H82L60,142H-60Z" fill="#fff6ee"/><path d="M-60,10H-34L-26,142H-44ZM-13,10H13L10,142H-10ZM34,10H60L44,142H26Z" fill="#cc3266"/><rect x="-88" y="2" width="176" height="14" rx="7" fill="#fff"/>' : '',
    has('caramel') ? `<path d="M-60,${top - 40}Q0,${top - 108} 60,${top - 40}q-4,34 -20,6q-10,40 -24,4q-14,34 -30,0q-14,34 -26,-4q-14,20 -20,-6Z" fill="#b5651d"/>` : '',
    has('nuts') ? each((a, b) => `<path d="M${a - 14},${b + 16}l8,-7l8,6l-7,7Z" fill="#d9a066"/>`) : '',
    has('choco-chips') ? each((a, b) => `<circle cx="${a + 10}" cy="${b + 4}" r="6" fill="#3d2117"/>`) : '',
    has('sprinkles') ? each((a, b, i) => `<rect x="${a - 8}" y="${b - 3}" width="16" height="6" rx="3" fill="${SPRINKLES[i % 5]}" transform="rotate(${i * 50} ${a} ${b})"/>`) : '',
    cream ? `<path d="M-42,${top - 58}q-6,-22 18,-24q-2,-20 24,-32q26,12 24,32q24,2 18,24q-42,20 -84,0Z" fill="#fff"/>` : '',
    has('cherry') ? `<circle cy="${top - R - cream - 8}" r="17" fill="#e53950"/><path d="M0,${top - R - cream - 24}q4,-12 18,-14" stroke="#5b8a3c" stroke-width="5" fill="none"/>` : '',
    '</svg>',
  ].join('')
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
