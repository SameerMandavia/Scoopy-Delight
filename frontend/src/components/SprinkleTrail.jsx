import { useEffect } from 'react'
import { useEffects } from '@/shared/context/EffectsContext'

const COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff', '#ff6b9a']
const STEP = 38        // px of pointer travel between sprinkles
const MAX_LIVE = 36    // never keep more than this many in the DOM

/** Mouse-only sprinkle trail. Off for touch, reduced-motion, and when the visitor switches it off in the footer. */
export default function SprinkleTrail() {
  const { trail, reduceMotion: reduce } = useEffects()

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    if (!trail || reduce || !canHover) return
    let last = null
    let live = 0

    const spawn = (x, y) => {
      if (live >= MAX_LIVE) return
      live++
      const el = document.createElement('span')
      const w = 3 + Math.random() * 2
      Object.assign(el.style, {
        position: 'fixed', left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${11 + Math.random() * 5}px`,
        borderRadius: '3px', background: COLORS[(Math.random() * COLORS.length) | 0], pointerEvents: 'none', zIndex: '1990',
      })
      el.setAttribute('aria-hidden', 'true')
      document.body.appendChild(el)
      const drift = (Math.random() - 0.5) * 36
      const rot = Math.random() * 360
      const a = el.animate(
        [
          { transform: `translate(-50%, -50%) rotate(${rot}deg) scale(1)`, opacity: 0.95 },
          { transform: `translate(calc(-50% + ${drift}px), calc(-50% + ${28 + Math.random() * 34}px)) rotate(${rot + 220}deg) scale(.5)`, opacity: 0 },
        ],
        { duration: 650 + Math.random() * 300, easing: 'ease-out', fill: 'forwards' },
      )
      const done = () => { el.remove(); live-- }
      a.onfinish = done
      a.oncancel = done
    }

    const onMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      if (!last) { last = { x: e.clientX, y: e.clientY }; return }
      if (Math.hypot(e.clientX - last.x, e.clientY - last.y) < STEP) return
      last = { x: e.clientX, y: e.clientY }
      spawn(e.clientX, e.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [trail, reduce])

  return null
}
