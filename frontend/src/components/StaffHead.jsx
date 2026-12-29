import { SECTIONS } from '../data/adminSections'

/** Title, one line of help and the main actions: the same place on every staff page. */
export default function StaffHead({ id, children }) {
  const { label, about } = SECTIONS.find((s) => s.id === id)
  return (
    <header className="staff-head">
      <div>
        <h1 className="plain-title">{label}</h1>
        {about && <p>{about}</p>}
      </div>
      {children && <div className="staff-actions">{children}</div>}
    </header>
  )
}
