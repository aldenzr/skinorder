import { Lines, Reveal } from '../lib/Reveal'

interface Props {
  n: string
  label: string
  title: React.ReactNode[]
  id: string
  aside?: React.ReactNode
  className?: string
}

/** Shared section opening: numbered mono label, masked serif headline, optional side note. */
export function SectionHead({ n, label, title, id, aside, className = '' }: Props) {
  return (
    <header className={'sh ' + className}>
      <div>
        {label && (
          <Reveal y={10}>
            <p className="mono sh-k">
              <span>{n}</span>
              {label}
            </p>
          </Reveal>
        )}
        <h2 id={id} className="serif sh-title">
          <Lines lines={title} />
        </h2>
      </div>
      {aside && (
        <Reveal className="sh-aside" delay={0.2}>
          {aside}
        </Reveal>
      )}
    </header>
  )
}
