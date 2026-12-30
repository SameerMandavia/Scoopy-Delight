import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useT } from '@/shared/context/LanguageContext'
import { useCatalog } from '@/shared/context/CatalogContext'
import { getFlavour } from '@/shared/data/flavours'

const TITLES = {
  '/': 'Home', '/menu': 'Menu', '/build': 'Build a Sundae', '/cart': 'Your Cart', '/checkout': 'Checkout',
  '/about': 'About Us', '/contact': 'Contact Us', '/wishlist': 'Your Favourites', '/track': 'Track Order', '/login': 'Log in', '/signup': 'Sign up', '/account': 'Your Account', '/admin': 'Admin Dashboard', '/kitchen': 'Kitchen', '/forgot-password': 'Forgot password', '/reset-password': 'New password',
}

const DESCS = {
  '/': 'Handcrafted small-batch ice cream: kulfi, sorbets and classics. Build your own sundae and get it delivered in about 30 minutes.',
  '/menu': 'Browse all Scoopy Delight flavours. Filter by category, vegan, eggless or nut-free, and pick your size and toppings.',
  '/build': 'Build your own sundae: choose a size, mix up to three flavours and pile on the toppings.',
  '/about': 'The story behind Scoopy Delight: small batches, fresh ingredients and a lot of happy scoops.',
  '/contact': 'Contact Scoopy Delight, find our opening hours and send us a message.',
  '/wishlist': 'Your favourite Scoopy Delight flavours, saved in one place.',
}
const PRIVATE = ['/cart', '/checkout', '/track', '/login', '/signup', '/account', '/admin', '/kitchen', '/forgot-password', '/reset-password']

const setMeta = (selector, attr, value) => { document.head.querySelector(selector)?.setAttribute(attr, value) }
function updateMeta(pathname, title) {
  const flavour = pathname.startsWith('/menu/') ? getFlavour(pathname.split('/')[2]) : null
  const desc = flavour ? `${flavour.name}: ${flavour.description}` : DESCS[pathname] ?? DESCS['/']
  setMeta('meta[name="description"]', 'content', desc)
  setMeta('meta[property="og:title"]', 'content', `${title} | Scoopy Delight`)
  setMeta('meta[property="og:description"]', 'content', desc)
  setMeta('meta[name="twitter:title"]', 'content', `${title} | Scoopy Delight`)
  setMeta('meta[name="twitter:description"]', 'content', desc)
  // keep private or error pages out of search results
  const noindex = PRIVATE.some((p) => pathname === p || pathname.startsWith(p + '/')) || title === 'Page not found' || title === 'Flavour not found'
  let robots = document.head.querySelector('meta[name="robots"]')
  if (noindex) {
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots) }
    robots.content = 'noindex'
  } else robots?.remove()
}

function titleFor(pathname) {
  if (TITLES[pathname]) return TITLES[pathname]
  if (pathname.startsWith('/track/')) return 'Order Tracking'
  if (pathname.startsWith('/menu/')) { const f = getFlavour(pathname.split('/')[2]); return f && !f.hidden ? f.name : 'Flavour not found' }
  return 'Page not found'
}

/**
 * Single-page apps don't reload, so screen-reader users get no cue that the page changed.
 * On every route change this updates the tab title (WCAG 2.4.2), announces the new page,
 * and moves focus to <main> so keyboard users continue from the top of the new content.
 */
export default function RouteAnnouncer() {
  const { pathname } = useLocation()
  const { t, tr } = useT()
  const [message, setMessage] = useState('')
  const first = useRef(true)
  useCatalog() // the name of a new flavour arrives with the menu
  const page = titleFor(pathname)

  useEffect(() => {
    if (first.current) { first.current = false; return }
    setMessage(t('nav.loaded', '{page} page loaded', { page: tr(page) }))
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  // before the page's own effects: an admin section may set a better title
  useLayoutEffect(() => { document.title = `${tr(page)} | Scoopy Delight`; updateMeta(pathname, page) }, [pathname, page, tr])

  return <div className="visually-hidden" role="status" aria-live="polite">{message}</div>
}
