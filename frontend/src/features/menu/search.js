import { HI } from '@/shared/data/hi'
import { toHindi } from '@/shared/data/hiText'

/** Lower case, and without the Hindi dot below a letter: कुल्फी finds कुल्फ़ी. */
const plain = (s) => s.normalize('NFD').replace(/\u093c/g, '').toLowerCase()

/** Does this flavour match what was typed? English and Hindi words both work, whatever the app's language is. */
export function matches(flavour, query) {
  const q = plain(query.trim())
  return !q || plain([flavour.name, flavour.category, flavour.description, toHindi(flavour.name), HI[`cat.${flavour.category}`], toHindi(flavour.description)].join(' ')).includes(q)
}
