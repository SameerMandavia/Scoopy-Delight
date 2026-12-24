const COLORS = ['#ff8fb1', '#7fdcb5', '#ffc83d', '#8e7cf0', '#ffffff']

/**
 * Small radial burst of coloured dots at viewport point (x, y). Pure DOM + Web Animations,
 * cleans up after itself. Callers decide whether motion is allowed before calling.
 */
export function sparkle(x, y, { count = 9, distance = 26 } = {}) {
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('span')
    const angle = (i / count) * Math.PI * 2
    Object.assign(dot.style, {
      position: 'fixed', left: `${x - 4}px`, top: `${y - 4}px`, width: '8px', height: '8px', borderRadius: '50%',
      background: COLORS[i % COLORS.length], pointerEvents: 'none', zIndex: '2000',
    })
    dot.setAttribute('aria-hidden', 'true')
    document.body.appendChild(dot)
    const dist = distance + (i % 3) * 8
    const a = dot.animate(
      [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 520, easing: 'ease-out', fill: 'forwards' },
    )
    a.onfinish = () => dot.remove()
    a.oncancel = () => dot.remove()
  }
}
