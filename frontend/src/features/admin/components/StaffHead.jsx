import { Link, useLocation } from 'react-router-dom'
import { AdminSkeleton } from '@/shared/ui/Skeleton'
import ThemeToggle from '@/shared/ui/ThemeToggle'
import { closedNow } from '@/shared/data/config'
import { useCatalog } from '@/shared/context/CatalogContext'
import { whenOpen } from '@/shared/utils/slots'
import { SECTIONS, sectionOf } from '@/shared/data/adminSections'

/** So that nobody forgets to open again. */
function ShopClosed({ link }) {
  useCatalog()
  const closed = closedNow()
  if (!closed) return null
  return <p className="shop-closed"><strong>The shop is closed</strong> {closed.until ? `until ${whenOpen(closed.until)}.` : 'until you open it.'}{link && <Link to="/admin?tab=shop">Change</Link>}</p>
}

/** Title, one line of help and the main actions: the same place on every staff page. */
export default function StaffHead({ id, children }) {
  const { label, about } = SECTIONS.find((s) => s.id === id)
  return (<>
    {id !== 'shop' && <ShopClosed link={id !== 'kitchen'} />}
    <header className="staff-head">
      <div>
        <h1 className="plain-title">{label}</h1>
        {about && <p>{about}</p>}
      </div>
      {children && <div className="staff-actions">{children}</div>}
      <div className="staff-mode"><ThemeToggle /></div>
    </header>
  </>)
}

/** While the session or the page itself is loading: already the right title and one placeholder. */
export function StaffLoading() {
  const id = sectionOf(useLocation())
  return <><StaffHead id={id} /><AdminSkeleton tab={id} /></>
}
