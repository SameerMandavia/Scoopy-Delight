/** Decorative wavy divider. `fill` is the colour of the section BELOW the wave. */
export default function WaveDivider({ fill = 'var(--sd-cream)', flip = false, className = '' }) {
  return (
    <svg
      className={`wave ${className}`}
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      style={flip ? { transform: 'scaleY(-1)' } : undefined}
    >
      <path
        fill={fill}
        d="M0,64 C120,100 240,100 360,64 C480,28 600,28 720,64 C840,100 960,100 1080,64 C1200,28 1320,28 1440,64 L1440,120 L0,120 Z"
      />
    </svg>
  )
}
