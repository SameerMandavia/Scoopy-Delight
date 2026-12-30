import { createContext, useContext, useLayoutEffect, useMemo, useReducer } from 'react'
import { getFlavour } from '@/shared/data/flavours'
import { MAX_QTY, STORAGE_KEY, SIZES, TOPPINGS } from '@/shared/data/config'
import { api } from '@/shared/utils/api'
import { sundaeImage } from '@/features/sundae/sundaeImage'
import { shortLines } from '@/features/orders/orders'
import { useCatalog } from '@/shared/context/CatalogContext'
import { calcTotals, makeKey, unitPrice, sundaeBase, getSize, CUSTOM_ID } from '@/shared/utils/pricing'

const CartContext = createContext(null)

const vesselOf = (v) => (v === 'cup' ? 'cup' : 'cone')
const clampQty = (q) => Math.max(1, Math.min(MAX_QTY, q))

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!raw || !Array.isArray(raw.items)) return { items: [], coupon: null }
    const items = raw.items
      .filter(
        (i) =>
          (i.id === CUSTOM_ID
            ? Array.isArray(i.scoops) && i.scoops.length === getSize(i.size).scoops && i.scoops.every((s) => getFlavour(s))
            : getFlavour(i.id)) &&
          SIZES.some((s) => s.id === i.size) &&
          Array.isArray(i.toppings) &&
          i.toppings.every((t) => TOPPINGS.some((x) => x.id === t)) &&
          Number.isInteger(i.qty),
      )
      .map((i) => ({ ...i, key: makeKey(i.id, i.size, i.toppings, i.scoops, i.vessel), qty: clampQty(i.qty), ...(i.id === CUSTOM_ID ? { vessel: vesselOf(i.vessel) } : {}) }))
    return { items, coupon: raw.coupon?.code && raw.coupon.percent > 0 ? raw.coupon : null }
  } catch {
    return { items: [], coupon: null }
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const { id, size, toppings, qty, scoops, vessel } = action
      const key = makeKey(id, size, toppings, scoops, vessel)
      const exists = state.items.find((i) => i.key === key)
      const items = exists
        ? state.items.map((i) => (i.key === key ? { ...i, qty: clampQty(i.qty + qty) } : i))
        : [...state.items, { key, id, size, toppings: [...toppings].sort(), qty: clampQty(qty), ...(scoops.length ? { scoops: [...scoops], vessel: vesselOf(vessel) } : {}) }]
      return { ...state, items }
    }
    case 'REMOVE_QTY': {
      const key = makeKey(action.id, action.size, action.toppings, action.scoops, action.vessel)
      const items = state.items
        .map((i) => (i.key === key ? { ...i, qty: i.qty - action.qty } : i))
        .filter((i) => i.qty > 0)
      return { ...state, items }
    }
    case 'SET_QTY':
      return {
        ...state,
        items: state.items.map((i) => (i.key === action.key ? { ...i, qty: clampQty(action.qty) } : i)),
      }
    case 'REMOVE':
      return { ...state, items: state.items.filter((i) => i.key !== action.key) }
    case 'COUPON':
      return { ...state, coupon: action.coupon }
    case 'CLEAR':
      return { items: [], coupon: null }
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  const { version } = useCatalog() // prices may change under the cart

  // layout effect: saved before the change is on screen, so a quick reload cannot lose it
  useLayoutEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      /* storage full or blocked - cart still works in memory */
    }
  }, [state])

  const value = useMemo(() => {
    const short = shortLines(state.items)
    const lines = state.items
      .map((i) => {
        if (i.id === CUSTOM_ID) {
          const flavour = { id: CUSTOM_ID, name: 'Custom Sundae', image: sundaeImage(i), custom: true }
          return {
            ...i, flavour, href: '/build', short: short[i.key],
            unit: unitPrice(sundaeBase(i.scoops), i.size, i.toppings),
          }
        }
        const flavour = getFlavour(i.id)
        return { ...i, flavour, short: short[i.key], href: `/menu/${i.id}`, unit: unitPrice(flavour.price, i.size, i.toppings) }
      })
    const count = lines.reduce((s, l) => s + l.qty, 0)
    return {
      lines,
      count,
      blocked: Object.keys(short).length > 0, // something cannot be made right now: see line.short
      coupon: state.coupon, // { code, percent, minOrder, … } or null: see calcTotals
      totals: calcTotals(lines, state.coupon),
      addItem: (id, size = 'small', toppings = [], qty = 1, scoops = [], vessel) =>
        dispatch({ type: 'ADD', id, size, toppings, qty, scoops, vessel }),
      /** Undo helper: subtract qty from a line, removing it at zero. */
      removeQty: (id, size, toppings, qty, scoops = [], vessel) => dispatch({ type: 'REMOVE_QTY', id, size, toppings, qty, scoops, vessel }),
      setQty: (key, qty) => dispatch({ type: 'SET_QTY', key, qty }),
      removeItem: (key) => dispatch({ type: 'REMOVE', key }),
      /** Asks the shop; throws its message (not valid, expired, used up...) if the code cannot be used. */
      applyCoupon: async (code) => {
        const coupon = await api(`/coupons/${encodeURIComponent(code.trim())}`)
        dispatch({ type: 'COUPON', coupon })
        return coupon
      },
      removeCoupon: () => dispatch({ type: 'COUPON', coupon: null }),
      clear: () => dispatch({ type: 'CLEAR' }),
    }
  }, [state, version])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>')
  return ctx
}
