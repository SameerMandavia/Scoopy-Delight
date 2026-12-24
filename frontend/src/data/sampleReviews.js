import { FLAVOURS } from './flavours'

// Demo content: a few deterministic sample reviews per flavour so the section isn't empty.
const NAMES = ['Aarav M.', 'Priya S.', 'Rohan K.', 'Ananya D.', 'Kabir J.', 'Meera R.', 'Ishaan T.', 'Diya P.', 'Vihaan G.', 'Sana L.']
const WHEN = ['2 days ago', '1 week ago', '3 weeks ago', '2 months ago']
const TEXT = {
  5: [
    '{n} is unreal - creamy, balanced and gone in minutes. Ordering again this weekend!',
    'Honestly the best {n} I have had. You can taste the real ingredients.',
    'Everyone at home fought over the last scoop of {n}. Five stars!',
    'Delivered fast and the {n} was still perfectly firm. Will be a regular order for us.',
  ],
  4: [
    'Really good {n}. Slightly sweeter than I expected, but I still loved it.',
    'Great texture and flavour. {n} arrived perfectly frozen.',
  ],
  3: ['{n} was decent, though I preferred a couple of the other flavours.'],
}

export function getSampleReviews(flavour) {
  const idx = Math.max(0, FLAVOURS.findIndex((f) => f.id === flavour.id))
  const pattern = flavour.rating >= 4.6 ? [5, 5, 4, 5] : flavour.rating >= 4.4 ? [5, 4, 5, 4] : [4, 5, 3, 4]
  return pattern.map((rating, i) => ({
    id: `sample-${flavour.id}-${i}`,
    name: NAMES[(idx * 3 + i * 2) % NAMES.length],
    rating,
    text: TEXT[rating][(idx + i) % TEXT[rating].length].replace('{n}', flavour.name),
    when: WHEN[i % WHEN.length],
    sample: true,
  }))
}
