import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { getSeason } from '@/shared/data/seasons'
import { useT } from '@/shared/context/LanguageContext'
import { useSeason } from '@/shared/context/SeasonContext'
import { useEffects } from '@/shared/context/EffectsContext'
import { useSound } from '@/shared/context/SoundContext'
import { sparkle } from '@/shared/utils/effects'
import { SHOP } from '@/shared/data/config'

const ROUTE_TIPS = {
  '/': 'Hi, I’m Scoop! Want to build your own sundae?',
  '/menu': 'Psst… Have you tried the Mango Sorbet?',
  '/build': 'Mix and match any flavours you like!',
  '/cart': 'Got a coupon code? Type it in before you check out.',
  '/checkout': 'Almost there! Just your details to go.',
  '/wishlist': 'Your favourites are waiting for a scoop.',
}
const tips = () => [
  ...(SHOP.prices.deliveryFee > 0 ? [`Free delivery on orders above ₹${SHOP.prices.freeDeliveryAbove}!`] : []),
  'Try the Kesar Pista Kulfi. It’s a classic!',
  `Toppings are just ₹${SHOP.prices.topping} each. Go wild!`,
  'You can tap the hero cone to change its flavours.',
  'Our look changes with the seasons and festivals. Come back soon!',
]

/** "Scoop Chef" mascot: eyes follow the pointer, waves on new pages, cheers when you add to cart, naps when idle. */
export default function ScoopChef() {
  const { chef, reduceMotion } = useEffects()
  const { play } = useSound()
  const { t, tr } = useT()
  const { season } = useSeason()
  const xmas = season === 'christmas'
  const rainy = season === 'rainy'
  const bubbles = getSeason(season).chef
  const { pathname } = useLocation()
  const [mood, setMood] = useState('idle') // idle | wave | cheer | sleep
  const [bubble, setBubble] = useState('')
  const [announce, setAnnounce] = useState('')
  const [tipIdx, setTipIdx] = useState(0)
  const rootRef = useRef(null)
  const pupils = useRef([])
  const timers = useRef({})
  const seen = useRef(new Set())
  const wrapRef = useRef(null)

  const say = useCallback((text, ms = 3800) => {
    setBubble(text)
    clearTimeout(timers.current.bubble)
    timers.current.bubble = setTimeout(() => setBubble(''), ms)
  }, [])
  const feel = useCallback((m, ms = 1600) => {
    setMood(m)
    clearTimeout(timers.current.mood)
    timers.current.mood = setTimeout(() => setMood('idle'), ms)
  }, [])

  // greet once per page per session
  useEffect(() => {
    if (!chef) return
    const key = pathname.startsWith('/track') ? '/track' : pathname.startsWith('/menu/') ? '/menu/x' : pathname
    if (seen.current.has(key)) return
    seen.current.add(key)
    const tip = key === '/track' ? 'Your scoops are on the way!' : key === '/menu/x' ? 'Great choice! Add some toppings?' : ROUTE_TIPS[key]
    if (!tip) return
    const t = setTimeout(() => { feel('wave'); say(tip) }, 900)
    return () => clearTimeout(t)
  }, [pathname, chef, feel, say])

  // react to app events
  useEffect(() => {
    if (!chef) return undefined
    const onAdd = () => { feel('cheer'); say(bubbles?.add ?? 'Yum! Added to your cart! 🍨', 2600) }
    const onOrder = () => {
      feel('cheer', 2600); say(bubbles?.order ?? 'Order placed! Thank you! 🎉', 4200)
      const r = wrapRef.current?.getBoundingClientRect()
      if (r && !reduceMotion) sparkle(r.left + r.width / 2, r.top + 20, { count: 14, distance: 70 })
    }
    window.addEventListener('sd:cart-add', onAdd)
    window.addEventListener('sd:order', onOrder)
    return () => { window.removeEventListener('sd:cart-add', onAdd); window.removeEventListener('sd:order', onOrder) }
  }, [chef, feel, say, reduceMotion, bubbles])

  // eyes follow the pointer; nap after 30s of no activity
  useEffect(() => {
    if (!chef) return undefined
    const wake = () => {
      setMood((m) => (m === 'sleep' ? 'idle' : m))
      clearTimeout(timers.current.sleep)
      timers.current.sleep = setTimeout(() => setMood((m) => (m === 'idle' ? 'sleep' : m)), 30000)
    }
    let raf = 0
    const move = (e) => {
      wake()
      if (reduceMotion || raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const r = rootRef.current?.getBoundingClientRect()
        if (!r) return
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.4)
        const d = Math.hypot(dx, dy) || 1
        const k = Math.min(2.6, d / 60)
        pupils.current.forEach((p) => p && (p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`))
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('keydown', wake)
    wake()
    const tm = timers.current
    return () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('keydown', wake)
      cancelAnimationFrame(raf); clearTimeout(tm.sleep)
    }
  }, [chef, reduceMotion])

  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout) }, [])

  if (!chef) return null

  const poke = () => {
    const all = tips(), tip = all[tipIdx % all.length]
    setTipIdx((i) => i + 1)
    feel('wave', 1800); say(tip, 5000); setAnnounce(tip); play('pop')
  }
  const asleep = mood === 'sleep'
  const happy = mood === 'cheer'

  return (
    <div className="chef-wrap" ref={wrapRef}>
      <AnimatePresence>
        {bubble && (
          <motion.div className="chef-bubble" aria-hidden="true" initial={{ opacity: 0, scale: 0.7, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
            {tr(bubble)}
          </motion.div>
        )}
      </AnimatePresence>
      <button type="button" ref={rootRef} className="chef" data-mood={mood} onClick={poke} aria-label={t('chef.label', 'Scoop, our chef mascot. Press for a tip')}>
        <svg viewBox="0 0 100 130" width="100%" height="100%" aria-hidden="true">
          <g className="chef-body">
            <path d="M32 78 L68 78 L50 122 Z" fill="#e8a24a" stroke="#c9803a" strokeWidth="2.5" strokeLinejoin="round" />
            <g className="chef-arm-l"><path d="M33 84 q-12 4 -13 14" stroke="#ff8fb1" strokeWidth="6" strokeLinecap="round" fill="none" /><circle cx="19" cy="99" r="4.5" fill="#fff" stroke="#e5cdd6" /></g>
            <g className="chef-arm-r"><path d="M67 84 q12 4 13 -6" stroke="#ff8fb1" strokeWidth="6" strokeLinecap="round" fill="none" /><circle cx="81" cy="76" r="4.5" fill="#fff" stroke="#e5cdd6" /></g>
            <circle cx="50" cy="56" r="27" fill="#ff8fb1" />
            <path d="M28 70 q3 12 7 0 z M62 72 q3 10 7 0 z" fill="#ff8fb1" />
            <ellipse cx="40" cy="44" rx="7" ry="4" fill="#fff" opacity=".35" />
            {rainy ? (
              <g>
                <path d="M50 4 V34" stroke="#6b5a7a" strokeWidth="3" strokeLinecap="round" />
                <path d="M16 28 Q20 2 50 1 Q80 2 84 28 Q74 20 67 28 Q58 20 50 28 Q42 20 33 28 Q26 20 16 28 Z" fill="#2f9cc4" />
              </g>
            ) : xmas ? (
              <g>
                <path d="M27 40 Q29 8 54 8 Q68 8 72 22 L74 40 Z" fill="#c8283c" />
                <rect x="23" y="35" width="54" height="11" rx="5.5" fill="#fff" stroke="#e5dff0" />
                <circle cx="72" cy="16" r="6.5" fill="#fff" stroke="#e5dff0" />
              </g>
            ) : (
            <g>
              <circle cx="38" cy="22" r="9" fill="#fff" stroke="#e5dff0" /><circle cx="50" cy="16" r="11" fill="#fff" stroke="#e5dff0" /><circle cx="62" cy="22" r="9" fill="#fff" stroke="#e5dff0" />
              <rect x="33" y="24" width="34" height="13" rx="3" fill="#fff" stroke="#e5dff0" />
            </g>
            )}
            {xmas && <g><path d="M31 77 Q50 92 69 77 L67 88 Q50 101 33 88 Z" fill="#c8283c" /><path d="M42 84 l-2 9 M52 87 l-1 9 M61 84 l1 8" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g>}
            {/* face */}
            {asleep ? (
              <g stroke="#3a2a4d" strokeWidth="2.4" strokeLinecap="round" fill="none"><path d="M38 56 q4 3 8 0" /><path d="M54 56 q4 3 8 0" /><path d="M45 68 q5 2 10 0" /></g>
            ) : (
              <>
                <g className="chef-eyes">
                  {[42, 58].map((x, i) => (
                    <g key={x}>
                      <circle cx={x} cy="55" r="6" fill="#fff" />
                      <circle ref={(el) => { pupils.current[i] = el }} className="chef-pupil" cx={x} cy="55" r="3.1" fill="#3a2a4d" />
                    </g>
                  ))}
                </g>
                <circle cx="35" cy="65" r="4" fill="#ff5c8a" opacity=".35" /><circle cx="65" cy="65" r="4" fill="#ff5c8a" opacity=".35" />
                {happy ? <path d="M42 66 q8 12 16 0 z" fill="#8c1d46" /> : <path d="M43 66 q7 7 14 0" stroke="#8c1d46" strokeWidth="2.6" strokeLinecap="round" fill="none" />}
              </>
            )}
          </g>
        </svg>
        {asleep && <span className="chef-zzz" aria-hidden="true">z<small>z</small></span>}
      </button>
      <span className="visually-hidden" role="status">{tr(announce)}</span>
    </div>
  )
}
