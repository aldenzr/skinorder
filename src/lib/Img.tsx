import manifest from '../data/images.json'

type Entry = { w: number; h: number; widths: number[] }
const M = manifest as Record<string, Entry>

interface Props extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> {
  /** key in images.json, e.g. "p/pc-bha" or "s/hero-a2" */
  k: string
  /** CSS sizes attribute; drives which derivative the browser picks */
  sizes: string
  alt: string
  priority?: boolean
}

/** Responsive <picture>: AVIF then WebP, widths never above the source file. */
export function Img({ k, sizes, alt, priority, ...rest }: Props) {
  const e = M[k]
  if (!e) throw new Error(`Missing image ${k}`)
  const base = `${import.meta.env.BASE_URL}img/`
  const set = (ext: string) => e.widths.map((w) => `${base}${k}-${w}.${ext} ${w}w`).join(', ')
  const fallback = `${base}${k}-${e.widths[Math.min(1, e.widths.length - 1)]}.webp`
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={fallback}
        width={e.w}
        height={e.h}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        {...rest}
      />
    </picture>
  )
}

export const imgRatio = (k: string) => M[k].w / M[k].h
