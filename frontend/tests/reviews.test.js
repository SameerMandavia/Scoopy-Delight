import { shortName } from '../src/features/reviews/reviews'

test('the home page shows a first name and one initial only', () => {
  expect(shortName('Asha Rao')).toBe('Asha R.')
  expect(shortName('  Asha   Devi Rao ')).toBe('Asha R.')
  expect(shortName('Asha')).toBe('Asha')
  expect(shortName('आशा राव')).toBe('आशा र.')
})
