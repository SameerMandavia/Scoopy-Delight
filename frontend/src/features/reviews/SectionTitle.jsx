/** Heading of a page section, in the display face. */
export default function SectionTitle({ id, children, className = '' }) {
  return <h2 id={id} className={`section-title ${className}`}>{children}</h2>
}
