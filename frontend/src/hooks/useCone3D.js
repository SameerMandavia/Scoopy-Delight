import { useEffect, useRef, useState } from 'react'

/** Is this device up to it? When in doubt the flat cone stays: it looks good too. */
export function canDraw3D(nav = navigator) {
  const net = nav.connection
  if (net?.saveData || /2g|3g/.test(net?.effectiveType ?? '')) return false
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

/** Puts the 3D cone into `box` once the page has finished loading. `on` is true while it is shown. */
export default function useCone3D({ enabled, season, toppings, wrapped, party, vessel, frame, wait = 1900, colors, centres, radii, onPick }) {
  const box = useRef(null)
  const cone = useRef(null)
  const latest = useRef(null)
  latest.current = { colors, toppings, wrapped, party, vessel, onPick }
  const [on, setOn] = useState(false)

  useEffect(() => {
    if (!enabled) return undefined
    let live = true
    const stop = () => { cone.current?.dispose(); cone.current = null; setOn(false) }
    const start = async () => {
      if (!live || !canDraw3D()) return
      try {
        const { createCone } = await import('../utils/coneScene')
        if (!live || !box.current) return
        cone.current = createCone(box.current, {
          season, frame, centres, radii, colors: latest.current.colors, toppings: latest.current.toppings, wrapped: latest.current.wrapped, vessel: latest.current.vessel,
          onPick: (i) => latest.current.onPick(i), onReady: () => { setOn(true); if (latest.current.party) cone.current?.cheer() }, onFail: stop,
        })
      } catch { stop() } // offline before the first visit, or no 3D after all
    }
    // after the page's own entrance, when the browser has nothing better to do
    let idle = 0
    const timer = setTimeout(() => { if (window.requestIdleCallback) idle = requestIdleCallback(start, { timeout: 3000 }); else start() }, wait)
    return () => { live = false; clearTimeout(timer); window.cancelIdleCallback?.(idle); stop() }
  }, [enabled, season]) // eslint-disable-line react-hooks/exhaustive-deps

  const key = colors.join()
  useEffect(() => { cone.current?.setColors(latest.current.colors) }, [key])
  const extra = toppings?.join()
  useEffect(() => { if (extra !== undefined) cone.current?.setToppings(latest.current.toppings) }, [extra])
  useEffect(() => { if (wrapped !== undefined) cone.current?.setWrapped(wrapped) }, [wrapped])
  useEffect(() => { if (vessel) cone.current?.setVessel(vessel) }, [vessel])
  useEffect(() => { if (party) cone.current?.cheer() }, [party])
  return { box, on, bounce: (i) => cone.current?.bounce(i) }
}
