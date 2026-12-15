import { useRef } from 'react'
import { CONCERNS, type ConcernId } from '../data/catalog'

interface Props {
  value: ConcernId | null
  onChange: (c: ConcernId) => void
  label?: string
  className?: string
  chipClass?: string
  renderChip?: (c: (typeof CONCERNS)[number], selected: boolean) => React.ReactNode
}

/** Accessible radiogroup: arrow keys move + select, one tab stop. */
export function ConcernPicker({ value, onChange, label = "What's bothering your skin?", className = '', chipClass = 'chip', renderChip }: Props) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const idx = Math.max(0, CONCERNS.findIndex((c) => c.id === value))

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const n = (i + dir + CONCERNS.length) % CONCERNS.length
    onChange(CONCERNS[n].id)
    refs.current[n]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={className}>
      {CONCERNS.map((c, i) => {
        const sel = c.id === value
        return (
          <button
            key={c.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            role="radio"
            aria-checked={sel}
            tabIndex={i === idx ? 0 : -1}
            className={chipClass}
            onClick={() => onChange(c.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {renderChip ? renderChip(c, sel) : c.name}
          </button>
        )
      })}
    </div>
  )
}
