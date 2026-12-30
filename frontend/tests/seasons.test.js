import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import defaults from '../src/shared/data/seasonDefaults.json'
import { SEASONS, SEASON_IDS, getSeason } from '../src/shared/data/seasons'
import { HI } from '../src/shared/data/hi'
import { defaultConfig, getConfig, hasErrors, parse, resetConfig, resolveSeason, saveConfig, validateSchedule } from '../src/shared/utils/seasonConfig'

const d = (m, day) => new Date(2026, m - 1, day, 12)

describe('parse (MM-DD)', () => {
  it('accepts real dates, including 02-29', () => {
    expect(parse('01-01')).toBe(1)
    expect(parse('02-29')).toBe(60)
    expect(parse('12-31')).toBe(366)
  })
  it.each(['13-01', '00-10', '04-31', '02-30', '1-1', '10/30', '', 'ab-cd'])('rejects %s', (s) => expect(parse(s)).toBeNull())
})

describe('resolveSeason', () => {
  const cfg = defaultConfig()
  it.each([
    [10, 20, 'navratri'], [10, 25, 'classic'], [10, 30, 'diwali'], [12, 25, 'christmas'], [3, 5, 'holi'], [3, 20, 'eid'],
    [1, 14, 'pongal'], [1, 26, 'tricolour'], [8, 15, 'tricolour'], [8, 28, 'raksha'], [9, 15, 'ganesh'], [7, 10, 'rainy'], [4, 10, 'summer'], [2, 10, 'winter'],
  ])('%i/%i -> %s', (m, day, want) => expect(resolveSeason(cfg, d(m, day))).toBe(want))
  it('manual mode ignores the date', () => expect(resolveSeason({ ...cfg, mode: 'manual', manual: 'eid' }, d(12, 25))).toBe('eid'))
  it('uses the fallback on a day no window covers', () => {
    expect(resolveSeason({ ...cfg, schedule: [{ season: 'holi', start: '03-01', end: '03-08' }], fallback: 'summer' }, d(7, 1))).toBe('summer')
  })
  it('a window can wrap over New Year', () => {
    const c = { ...cfg, schedule: [{ season: 'winter', start: '12-20', end: '01-05' }], fallback: 'classic' }
    expect([d(12, 28), d(1, 3)].map((x) => resolveSeason(c, x))).toEqual(['winter', 'winter'])
    expect(resolveSeason(c, d(1, 10))).toBe('classic')
  })
})

describe('the default schedule', () => {
  it('has no invalid dates and no overlaps', () => expect(hasErrors(validateSchedule(defaults.schedule))).toBe(false))
  it('covers every day of the year (no gaps, so the fallback is never needed)', () => {
    const c = defaultConfig()
    for (let day = 0; day < 366; day++) {
      const date = new Date(2024, 0, 1 + day, 12) // 2024 is a leap year
      expect(c.schedule.some((r) => resolveSeason({ ...c, fallback: '??' }, date) !== '??'), date.toDateString()).toBe(true)
    }
  })
  it('only uses themes that exist', () => expect(defaults.schedule.every((r) => SEASON_IDS.includes(r.season))).toBe(true))
})

describe('validateSchedule', () => {
  it('flags bad dates per field', () => {
    const e = validateSchedule([{ season: 'holi', start: '13-01', end: '03-08' }, { season: 'eid', start: '03-18', end: '3-22' }])
    expect(e[0].start).toBeTruthy(); expect(e[1].end).toBeTruthy()
  })
  it('flags overlaps and names the first row', () => {
    const e = validateSchedule([{ season: 'holi', start: '03-01', end: '03-10' }, { season: 'eid', start: '03-10', end: '03-20' }])
    expect(e[1].row).toMatch(/Overlaps row 1/)
  })
  it('detects an overlap across New Year', () => {
    const e = validateSchedule([{ season: 'winter', start: '12-20', end: '01-05' }, { season: 'pongal', start: '01-03', end: '01-10' }])
    expect(hasErrors(e)).toBe(true)
  })
  it('touching but not overlapping is fine', () => {
    expect(hasErrors(validateSchedule([{ season: 'holi', start: '03-01', end: '03-08' }, { season: 'eid', start: '03-09', end: '03-12' }]))).toBe(false)
  })
})

describe('stored config', () => {
  it('falls back to the defaults when nothing (or junk) is stored', () => {
    expect(getConfig()).toEqual(defaultConfig())
    localStorage.setItem('scoopy-delight:theme-config:v1', '{not json')
    expect(getConfig()).toEqual(defaultConfig())
  })
  it('round-trips and can be reset', () => {
    saveConfig({ ...defaultConfig(), mode: 'manual', manual: 'holi' })
    expect(getConfig()).toMatchObject({ mode: 'manual', manual: 'holi' })
    resetConfig()
    expect(getConfig().mode).toBe('auto')
  })
  it('drops unknown themes and bad rows', () => {
    localStorage.setItem('scoopy-delight:theme-config:v1', JSON.stringify({ mode: 'manual', manual: 'nope', fallback: 'zzz', schedule: [{ season: 'holi', start: '03-01', end: '03-08' }, { season: 'fake', start: '01-01', end: '01-02' }, { season: 'eid', start: 'x', end: 'y' }] }))
    const c = getConfig()
    expect(c.manual).toBe('classic'); expect(c.fallback).toBe('classic'); expect(c.schedule).toHaveLength(1)
  })
})

describe('theme registry stays complete (add a theme => these tell you what you forgot)', () => {
  const root = path.resolve(import.meta.dirname, '..')
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  const mainJsx = fs.readFileSync(path.join(root, 'src/main.jsx'), 'utf8')
  it('ids are unique', () => expect(new Set(SEASON_IDS).size).toBe(SEASON_IDS.length))
  it.each(SEASONS.filter((s) => s.id !== 'classic').map((s) => s.id))('%s has a CSS file that main.jsx imports', (id) => {
    expect(fs.existsSync(path.join(root, `src/styles/seasons/${id}.css`))).toBe(true)
    expect(mainJsx).toContain(`styles/seasons/${id}.css`)
  })
  it('every theme id is in the pre-paint script in index.html', () => {
    const known = /var KNOWN = '([^']+)'/.exec(html)[1].split(' ')
    expect(known.sort()).toEqual([...SEASON_IDS].sort())
  })
  it.each(SEASONS.map((s) => s.id))('%s has the display fields', (id) => {
    const s = getSeason(id)
    expect(s.label && s.emoji && s.pill && s.words.length === 5 && s.swatch.length === 3 && s.badge.text && s.badge.bg).toBeTruthy()
  })
  it('every pill has a Hindi translation', () => expect(SEASON_IDS.filter((id) => !HI[`pill.${id}`] && id !== 'classic')).toEqual([]))
})

describe('server and browser know the same themes', () => {
  it('matches the list in ThemeController.java', () => {
    const java = fs.readFileSync(path.join(import.meta.dirname, '../../backend/src/main/java/com/scoopydelight/theme/ThemeController.java'), 'utf8')
    expect(java.match(/String ID = "([^"]+)"/)[1].split('|').sort()).toEqual([...SEASON_IDS].sort())
  })
})
