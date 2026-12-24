import { motion, useScroll, useSpring } from 'framer-motion'

/** Gradient bar that fills as the page scrolls. Lives at the bottom edge of the navbar. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 })
  return (
    <div className="nav-progress-clip" aria-hidden="true">
      <motion.div className="scroll-progress" style={{ scaleX }} />
    </div>
  )
}
