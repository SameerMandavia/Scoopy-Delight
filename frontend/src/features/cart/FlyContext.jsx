import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { useT } from '@/shared/context/LanguageContext'
import { useCart } from './CartContext'
import { useToast } from '@/shared/context/ToastContext'
import { useUI } from '@/shared/context/UIContext'
import { useSound } from '@/shared/context/SoundContext'
import { useEffects } from '@/shared/context/EffectsContext'
import { getFlavour } from '@/shared/data/flavours'
import { sparkle } from '@/shared/utils/effects'

const FlyContext = createContext(null)

const FLIGHT_MS = 700
const SIZE = 56


/** Points along a quadratic bezier, used as WAAPI keyframes so the path is a real curve. */
function buildFrames(from, to, steps = 24) {
  const cx = (from.x + to.x) / 2
  const cy = Math.min(from.y, to.y) - 120 // control point lifted above both ends
  const frames = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = (1 - t) ** 2 * from.x + 2 * (1 - t) * t * cx + t ** 2 * to.x
    const y = (1 - t) ** 2 * from.y + 2 * (1 - t) * t * cy + t ** 2 * to.y
    const scale = 1 - 0.75 * t
    frames.push({
      transform: `translate(${x - SIZE / 2}px, ${y - SIZE / 2}px) scale(${scale})`,
      opacity: t > 0.92 ? 1 - (t - 0.92) / 0.08 * 0.6 : 1,
      offset: t,
    })
  }
  return frames
}

export function FlyProvider({ children }) {
  const { addItem, removeQty, count } = useCart()
  const { show } = useToast()
  const { t, tr } = useT()
  const { openCart } = useUI()
  const { play } = useSound()
  const { reduceMotion } = useEffects()
  const { isAdmin } = useAuth()
  const cartRef = useRef(null) // set by Navbar to the always-visible cart icon
  const [inFlight, setInFlight] = useState(0) // items saved but whose image hasn't landed yet
  const [bump, setBump] = useState(0)

  const registerCart = useCallback((el) => {
    cartRef.current = el
  }, [])

  /**
   * Saves the item immediately, then (if motion is allowed) flies a round copy
   * of the image from `sourceEl` to the cart icon. Positions are read at call time.
   */
  const addToCart = useCallback(
    ({ id, size = 'small', toppings = [], qty = 1, scoops = [], vessel, name, sourceEl, imageSrc }) => {
      if (isAdmin) { show({ message: 'Admin accounts can’t place orders. Log out to shop as a customer.' }); return }
      if (getFlavour(id)?.soldOut) { show({ message: t('card.soldNow', '{name} is sold out right now.', { name: tr(getFlavour(id).name) }) }); return }
      addItem(id, size, toppings, qty, scoops, vessel) // never waits for the animation
      play('pop')
      show({
        message: t('cart.addedToast', '{n} × {name} added to cart', { n: qty, name: tr(name ?? getFlavour(id)?.name ?? 'Item') }),
        actions: [
          { label: t('adr.undo', 'Undo'), onClick: () => removeQty(id, size, toppings, qty, scoops, vessel) },
          { label: t('cart.view', 'View cart'), onClick: openCart },
        ],
      })

      const target = cartRef.current?.getBoundingClientRect()
      const source = sourceEl?.getBoundingClientRect()
      const canFly =
        !reduceMotion &&
        typeof Element.prototype.animate === 'function' &&
        target && source && target.width > 0 && source.width > 0

      if (!canFly) {
        setBump((b) => b + 1)
        return
      }

      setInFlight((n) => n + qty)
      const from = { x: source.left + source.width / 2, y: source.top + source.height / 2 }
      const to = { x: target.left + target.width / 2, y: target.top + target.height / 2 }

      const el = document.createElement('img')
      el.src = imageSrc || sourceEl.currentSrc || sourceEl.src
      el.alt = ''
      el.setAttribute('aria-hidden', 'true')
      Object.assign(el.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: `${SIZE}px`,
        height: `${SIZE}px`,
        borderRadius: '50%',
        objectFit: 'cover',
        border: '3px solid #fff',
        boxShadow: '0 6px 16px rgba(120, 60, 120, .35)',
        pointerEvents: 'none',
        zIndex: '2000',
        willChange: 'transform, opacity',
      })
      document.body.appendChild(el)

      let done = false
      const land = () => {
        if (done) return
        done = true
        el.remove()
        setInFlight((n) => Math.max(0, n - qty))
        setBump((b) => b + 1)
        play('land')
        sparkle(to.x, to.y)
        window.dispatchEvent(new CustomEvent('sd:cart-add'))
      }
      try {
        const anim = el.animate(buildFrames(from, to), { duration: FLIGHT_MS, easing: 'ease-in-out', fill: 'forwards' })
        anim.onfinish = land
        anim.oncancel = land
      } catch {
        land()
      }
    },
    [addItem, removeQty, show, openCart, play, reduceMotion, isAdmin, t, tr],
  )

  const value = useMemo(
    () => ({ addToCart, registerCart, bump, badgeCount: Math.max(0, count - inFlight) }),
    [addToCart, registerCart, bump, count, inFlight],
  )
  return <FlyContext.Provider value={value}>{children}</FlyContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useFly = () => {
  const ctx = useContext(FlyContext)
  if (!ctx) throw new Error('useFly must be used inside <FlyProvider>')
  return ctx
}
