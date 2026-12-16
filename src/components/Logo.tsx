import raw from '../assets/brand/skinorder-symbol.svg?raw'

// Path and viewBox come verbatim from the traced original (99.71% pixel match). Never edit them.
const viewBox = raw.match(/viewBox="([^"]+)"/)![1]
const d = raw.match(/ d="([^"]+)"/)![1]

export function Symbol({ size = 32, title }: { size?: number; title?: string }) {
  const [, , w, h] = viewBox.split(' ').map(Number)
  return (
    <svg
      viewBox={viewBox}
      height={size}
      width={(size * w) / h}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      style={{ flex: 'none' }}
    >
      <path fill="currentColor" fillRule="evenodd" d={d} />
    </svg>
  )
}

export function Lockup({ size = 34 }: { size?: number }) {
  return (
    <span className="lockup" style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.28 }}>
      <Symbol size={size} />
      {/* plain wordmark in the page's own sans */}
      <span style={{ fontFamily: 'var(--sans)', fontSize: size * 0.74, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.025em' }}>
        Skinorder
      </span>
    </span>
  )
}
