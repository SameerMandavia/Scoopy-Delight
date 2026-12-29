/** Every page of the staff area, in the order of the sidebar. English on purpose, like the whole admin area. */
export const GROUPS = [
  { name: 'Every day', items: [
    { id: 'overview', label: 'Overview', about: 'How the shop is doing and what needs you now.' },
    { id: 'orders', label: 'Orders', about: 'Find an order, change its status or save the list as a file.' },
    { id: 'kitchen', label: 'Kitchen', to: '/kitchen' },
    { id: 'messages', label: 'Messages', about: 'What customers send from the Contact page. You answer from your own email app.' },
  ] },
  { name: 'Your shop', items: [
    { id: 'menu', label: 'Menu', about: 'Flavours, prices and stock. A price or stock is saved when you leave the box.' },
    { id: 'coupons', label: 'Coupons', about: 'Codes that customers type in the cart.' },
    { id: 'shop', label: 'Shop details', about: 'Contact details, opening hours, days off, delivery and order emails.' },
    { id: 'staff', label: 'Staff logins', about: 'For the people in the kitchen. They see orders, but no customers, addresses or prices.' },
    { id: 'themes', label: 'Themes', about: 'The look that visitors see. This admin area always keeps its own look.' },
  ] },
  { name: 'Records', items: [
    { id: 'reports', label: 'Reports', about: 'Your best hours, the customers who come back, and what each coupon brought in.' },
    { id: 'customers', label: 'Customers', about: 'Everyone with an account.' },
    { id: 'activity', label: 'Activity', about: 'Who changed what, newest first.' },
  ] },
]
export const SECTIONS = GROUPS.flatMap((g) => g.items)
export const TABS = SECTIONS.filter((s) => !s.to)
export const sectionLink = (s) => s.to ?? (s.id === 'overview' ? '/admin' : `/admin?tab=${s.id}`)

/** The staff area has its own layout: no shop menu, footer or decorations. */
export const isStaffPath = (pathname) => pathname === '/admin' || pathname === '/kitchen'
export const sectionOf = ({ pathname, search }) => {
  if (pathname === '/kitchen') return 'kitchen'
  const tab = new URLSearchParams(search).get('tab')
  return TABS.some((t) => t.id === tab) ? tab : 'overview'
}
