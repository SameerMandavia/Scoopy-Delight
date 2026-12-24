import { useState } from 'react'

const FALLBACK = '/images/fallback.svg'

/** <img> with lazy loading (unless `eager`), fixed dimensions to avoid layout shift, and a broken-image fallback. */
export default function SafeImage({ src, alt, eager = false, width = 800, height = 600, className, ...rest }) {
  const [failed, setFailed] = useState(false)
  return (
    <img
      src={failed ? FALLBACK : src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      decoding="async"
      className={className}
      onError={() => setFailed(true)}
      {...rest}
    />
  )
}
