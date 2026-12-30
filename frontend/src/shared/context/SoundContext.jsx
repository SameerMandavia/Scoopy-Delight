import { useSeason } from './SeasonContext'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const SoundContext = createContext(null)
const KEY = 'scoopy-delight:sound'

/** Each sound is a list of short synthesized notes - no audio files to download. */
const SOUNDS = {
  pop: [{ f: 420, to: 880, d: 0.09, type: 'sine', g: 0.18 }],
  land: [{ f: 300, to: 180, d: 0.12, type: 'triangle', g: 0.2 }, { f: 660, to: 990, d: 0.1, type: 'sine', g: 0.14, at: 0.07 }],
  heart: [{ f: 520, to: 780, d: 0.1, type: 'sine', g: 0.16 }, { f: 780, to: 1040, d: 0.12, type: 'sine', g: 0.14, at: 0.08 }],
  remove: [{ f: 520, to: 220, d: 0.14, type: 'triangle', g: 0.14 }],
  order: [0, 0.55].flatMap((at) => [880, 1175, 1568].map((f, i) => ({ f, to: f, d: 0.3, type: 'triangle', g: 0.4, at: at + i * 0.12 }))), // the kitchen's bell
  success: [523, 659, 784, 1047].map((f, i) => ({ f, to: f, d: 0.16, type: 'sine', g: 0.15, at: i * 0.1 })),
}

/** Christmas theme: sleigh-bell style jingles replace the plain sounds. */
const bell = (f, at = 0, d = 0.22) => ({ f, to: f, d, type: 'triangle', g: 0.13, at })
const SOUNDS_XMAS = {
  pop: [bell(1568, 0, 0.14), bell(2093, 0.06, 0.16)],
  land: [bell(1319), bell(1568, 0.08), bell(2093, 0.16, 0.26)],
  heart: [bell(1175), bell(1568, 0.09)],
  remove: [bell(1047, 0, 0.12), bell(784, 0.08, 0.16)],
  success: [659, 659, 659, 659, 659, 659, 659, 784, 523, 587, 659].map((f, i) => bell(f, i * 0.13 + (i > 6 ? 0.1 : 0), i === 10 ? 0.5 : 0.18)),
}

/** Rainy theme: soft water-drop plinks. */
const drop = (f, at = 0, d = 0.12) => ({ f, to: f * 0.6, d, type: 'sine', g: 0.16, at })
const SOUNDS_RAIN = {
  pop: [drop(900)],
  land: [drop(1100), drop(780, 0.08, 0.16)],
  heart: [drop(1000), drop(1300, 0.08)],
  remove: [drop(700, 0, 0.16)],
  success: [880, 1047, 1319, 1568].map((f, i) => drop(f, i * 0.11, 0.2)),
}

export function SoundProvider({ children }) {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(KEY) === 'on' } catch { return false }
  })
  const ctxRef = useRef(null)
  const seasonId = useSeason().season
  const xmas = seasonId === 'christmas'
  const rainy = seasonId === 'rainy'

  useEffect(() => {
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off') } catch { /* ignore */ }
  }, [enabled])

  const run = useCallback((name) => {
    const notes = (xmas && SOUNDS_XMAS[name]) || (rainy && SOUNDS_RAIN[name]) || SOUNDS[name]
    const AC = window.AudioContext || window.webkitAudioContext
    if (!notes || !AC) return
    try {
      ctxRef.current ??= new AC()
      const ctx = ctxRef.current
      if (ctx.state === 'suspended') ctx.resume()
      const t0 = ctx.currentTime
      for (const n of notes) {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const start = t0 + (n.at ?? 0)
        osc.type = n.type
        osc.frequency.setValueAtTime(n.f, start)
        osc.frequency.exponentialRampToValueAtTime(n.to, start + n.d)
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(n.g, start + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d)
        osc.connect(gain).connect(ctx.destination)
        osc.start(start)
        osc.stop(start + n.d + 0.02)
      }
    } catch { /* audio is a nice-to-have */ }
  }, [xmas, rainy])

  // ring: also when shop sounds are off; the kitchen has its own switch
  const play = useCallback((name) => { if (enabled) run(name) }, [enabled, run])

  const toggle = useCallback(() => {
    setEnabled((on) => {
      if (!on) run('pop') // confirm "sound on" - runs inside the click gesture
      return !on
    })
  }, [run])

  const value = useMemo(() => ({ enabled, play, toggle, ring: run }), [enabled, play, toggle, run])
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSound = () => {
  const ctx = useContext(SoundContext)
  if (!ctx) throw new Error('useSound must be used inside <SoundProvider>')
  return ctx
}
