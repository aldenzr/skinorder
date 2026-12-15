const s = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const Arrow = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden {...s}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
)
export const Bag = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...s}>
    <path d="M4 6.5h12l-.9 10.2a1.5 1.5 0 0 1-1.5 1.3H6.4a1.5 1.5 0 0 1-1.5-1.3L4 6.5Z" />
    <path d="M7.2 6.5V5.4a2.8 2.8 0 0 1 5.6 0v1.1" />
  </svg>
)
export const Menu = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden {...s}>
    <path d="M3 8h16M3 14h16" />
  </svg>
)
export const Close = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden {...s}>
    <path d="M5 5l10 10M15 5 5 15" />
  </svg>
)
export const Plus = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden {...s}>
    <path d="M7 2v10M2 7h10" />
  </svg>
)
export const Minus = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden {...s}>
    <path d="M2 7h10" />
  </svg>
)
export const Sun = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden {...s}>
    <circle cx="9" cy="9" r="3.4" />
    <path d="M9 1.5v1.8M9 14.7v1.8M1.5 9h1.8M14.7 9h1.8M3.7 3.7l1.3 1.3M13 13l1.3 1.3M3.7 14.3 5 13M13 5l1.3-1.3" />
  </svg>
)
export const Moon = ({ size = 18 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden {...s}>
    <path d="M14.8 11.2A6.3 6.3 0 0 1 6.8 3.2a6.3 6.3 0 1 0 8 8Z" />
  </svg>
)
export const Back = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden {...s}>
    <path d="M13 8H3M7 4 3 8l4 4" />
  </svg>
)
