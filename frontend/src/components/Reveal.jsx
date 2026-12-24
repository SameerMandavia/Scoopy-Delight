import { motion } from 'framer-motion'

/** Fades/slides children in when they scroll into view. Reduced-motion is handled by <MotionConfig> in App. */
export default function Reveal({ children, delay = 0, y = 32, className, as = 'div' }) {
  const Tag = motion[as]
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
    >
      {children}
    </Tag>
  )
}
