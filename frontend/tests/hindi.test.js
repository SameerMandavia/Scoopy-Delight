import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { TOPPINGS, openingHours, SIZES } from '../src/shared/data/config'
import { CATEGORIES } from '../src/shared/data/categories'
import { DIETS, FLAVOURS } from '../src/shared/data/flavours'
import { HI } from '../src/shared/data/hi'
import { toHindi } from '../src/shared/data/hiText'
import { SEASONS } from '../src/shared/data/seasons'
import { STAGES } from '../src/features/orders/orders'
import { validateLogin, validateSignup } from '../src/features/auth/auth'
import { validateCheckout, validateContact } from '../src/shared/utils/validation'
import { matches } from '../src/features/menu/search'

const missing = (texts) => texts.filter((x) => !/[\u0900-\u097f]/.test(toHindi(x)))
const files = (dir, end) => readdirSync(new URL(dir, import.meta.url), { recursive: true }).map(String).filter((f) => f.endsWith(end)).map((f) => readFileSync(new URL(`${dir}${f.replaceAll('\\', '/')}`, import.meta.url), 'utf8'))
const holes = (s) => [...new Set(s.match(/\{\w+\}/g) ?? [])].sort()

describe('Hindi', () => {
  const source = files('../src/', '.jsx').join('\n').replace(/\/\*\*.*?\*\//gs, '')
  const calls = [...source.matchAll(/\bt(?:ext)?\('([^']+)',\s*(?:[^'"`(),]+\? )?(?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)].map((m) => ({ key: m[1], en: m[2] ?? m[3] }))

  it('has a text for every key the screens use', () => {
    expect(calls.length).toBeGreaterThan(250)
    const keys = [...source.matchAll(/\bt(?:ext)?\('([^']+)',/g)].map((m) => m[1])
    expect(keys.filter((k) => !HI[k])).toEqual([])
  })
  it('has a text for every key that is put together in code', () => {
    const keys = [
      ...SIZES.flatMap((s) => [`size.${s.id}`, `vol.${s.scoops}`]), ...DIETS.map((d) => `diet.${d.id}`), ...['All', ...CATEGORIES.map((c) => c.id)].map((c) => `cat.${c}`),
      ...STAGES.flatMap((s) => [`st.${s.id}`, `st.${s.id}.t`, `notif.${s.id}`]), 'notif.cancelled', ...openingHours().map(([d]) => `hours.${d}`), ...[1, 2, 3, 4, 5].map((n) => `star.${n}`),
      ...['top', 'middle', 'bottom'].map((p) => `cone.${p}`), ...['EARNED', 'USED', 'RETURNED', 'REMOVED'].map((k) => `pts.${k}`), ...['nf', 'xmas.404', 'rain.404'].flatMap((k) => [`${k}.title`, `${k}.text`]),
      ...SEASONS.filter((s) => s.notfound).flatMap((s) => [`fest.${s.id}.404.title`, `fest.${s.id}.404.text`]), ...SEASONS.filter((s) => s.banner).flatMap((s) => [`fest.${s.id}.head`, `fest.${s.id}.text`]),
    ]
    expect(keys.filter((k) => !HI[k])).toEqual([])
  })
  it('keeps every {placeholder}', () => expect(calls.filter(({ key, en }) => holes(en).join() !== holes(HI[key] ?? '').join()).map((c) => c.key)).toEqual([]))

  it('covers the menu data', () => expect(missing([
    ...FLAVOURS.flatMap((f) => [f.name, f.description]), ...TOPPINGS.map((x) => x.label), ...openingHours().map(([, h]) => h), 'Closed', 'Free delivery on orders above ₹300!', 'Toppings are just ₹25 each. Go wild!', 'Psst… Have you tried the Mango Sorbet?', ...SEASONS.flatMap((s) => Object.values(s.chef ?? {})),
  ])).toEqual([]))
  it('covers every form message', () => {
    const v = (over) => ({ name: '', email: '', password: '', confirm: '', phone: '', address: '', pin: '', message: '', ...over })
    const bad = v({ name: 'a', email: 'a', password: 'a', confirm: 'b', phone: '1', address: 'a', pin: '1', message: 'a' })
    const all = [validateLogin, validateSignup, validateCheckout, validateContact].flatMap((check) => [v(), bad].flatMap((x) => Object.values(check(x))))
    expect(all.length).toBeGreaterThan(15); expect(missing(all)).toEqual([])
  })
  it('covers every server message a customer can get', () => {
    const java = files('../../backend/src/main/java/', '.java').join('\n')
    const texts = [...java.matchAll(/(?:ApiException\.\w+\(|new ApiException\(HttpStatus\.\w+, |message = |forStatusAndDetail\([\w.]+, )"([^"]+)"(?= ?[),])/g)].map((m) => m[1])
    expect(texts.length).toBeGreaterThan(40)
    // only the admin pages (or the server's own start-up) can show these
    const admin = /JWT_SECRET|BIRTHDAY_PERCENT|SLOT_CAPACITY|time zone|last day|page number|date is too far|unit must|orders do not exist|Discount must|[Mm]inimum order|Price |Stock |usage limit|for the code|Staff accounts|No such message|Sample orders|phone number with|full link|time like|Closing time|That amount|coupon title|coupon description|not both|no such category|no such flavour|choose up to 40|500 PIN codes|Every PIN code|one valid email|Flavour name|for the flavour|Flavour description|allergies|allergy answers|flavour named|new flavour|The photo|closed message|opening time in|staff login|Only an admin|Address must/
    expect(missing(texts.filter((x) => !admin.test(x)))).toEqual([])
  })
  it('covers server messages with a number or a name in them', () => {
    expect(toHindi('This coupon needs items worth ₹1,200 or more.')).toContain('₹1,200')
    expect(toHindi('Sorry, we do not deliver to PIN code 110001.')).toContain('110001')
    expect(toHindi('Prices changed: your total is now ₹300. Please check and order again.')).toContain('₹300')
    expect(toHindi('Sorry, we do not have enough Mango Sorbet left. Please update your cart.')).toContain('मैंगो सॉर्बे')
    expect(toHindi('You can save up to 10 addresses. Please delete one first.')).toContain('10')
  })
  it('leaves unknown text alone', () => { expect(toHindi('Asha')).toBe('Asha'); expect(toHindi('constructor')).toBe('constructor'); expect(toHindi(undefined)).toBe(undefined) })
})

describe('menu search', () => {
  const found = (q) => FLAVOURS.filter((f) => matches(f, q)).map((f) => f.id)
  it('finds flavours by English or Hindi words', () => {
    expect(found('KULFI')).toEqual(['rose-kulfi', 'kesar-pista-kulfi'])
    expect(found('कुल्फ़ी')).toEqual(['rose-kulfi', 'kesar-pista-kulfi'])
    expect(found('कुल्फी')).toEqual(found('कुल्फ़ी')) // typed without the dot
    expect(found('आम')).toContain('mango-sorbet')
    expect(found('zzzz')).toEqual([]); expect(found(' ')).toHaveLength(14)
  })
})
