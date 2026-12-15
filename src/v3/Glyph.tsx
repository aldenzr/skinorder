import type { ConcernId } from '../data/catalog'

/* One small solid mark per skin concern, drawn for Skinorder.
   Breakouts: a cluster. Dullness: a glint of light. Dryness: a drop. Redness: two calming leaves. */
const SHAPES: Record<ConcernId, React.ReactNode> = {
  breakouts: (
    <>
      <circle cx="12" cy="7.4" r="5" />
      <circle cx="6.9" cy="16" r="5" />
      <circle cx="17.1" cy="16" r="5" />
    </>
  ),
  dullness: <path d="M12 .8c.9 6.4 4 9.9 11.2 11.2C16 13.1 12.9 16.6 12 23.2 11.1 16.6 8 13.1.8 12 8 10.7 11.1 7.2 12 .8Z" />,
  dryness: <path d="M12 1.2c3.9 5 7.4 9.4 7.4 13.6a7.4 7.4 0 0 1-14.8 0C4.6 10.6 8.1 6.2 12 1.2Z" />,
  redness: (
    <>
      <path d="M11.4 21.8C4.6 19.5 2.2 12.3 4.8 3.6c6.8 2.3 9.2 9.5 6.6 18.2Z" />
      <path d="M12.6 21.8C10 13.1 12.4 5.9 19.2 3.6c2.6 8.7.2 15.9-6.6 18.2Z" />
    </>
  ),
}

export function Glyph({ c, size = 28 }: { c: ConcernId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      {SHAPES[c]}
    </svg>
  )
}
