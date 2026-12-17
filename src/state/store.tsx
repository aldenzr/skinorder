import { flyToBag } from '../lib/flyToBag'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { PRODUCTS, type BrandId, type ConcernId, type Fit, type Plan, type StepId, productById, routineSummary, round2 } from '../data/catalog'

export type CartLine =
  | { key: string; kind: 'product'; productId: string; qty: number }
  | { key: string; kind: 'routine'; concern: ConcernId; plan?: Plan; fit?: Fit; weeks?: number; qty: number }

/** Optional extras on a routine box: moisturiser texture from the consult, refill cadence from the box. */
export interface RoutineOpts {
  fit?: Fit
  weeks?: number
}

export const routineKey = (c: ConcernId, plan: Plan = 'both', o: RoutineOpts = {}) =>
  'r:' + c + (plan === 'both' ? '' : ':' + plan) + (o.fit ? ':' + o.fit : '') + (o.weeks ? ':w' + o.weeks : '')

export interface ShopFilter {
  step: StepId | 'all'
  brand: BrandId | 'all'
}

interface Store {
  /** the concern picked on the hero orbit (null until someone picks) */
  picked: ConcernId | null
  setPicked: (c: ConcernId | null) => void
  /** shop-by-step filters, settable from other sections */
  shop: ShopFilter
  setShop: (f: ShopFilter) => void
  concern: ConcernId
  setConcern: (c: ConcernId) => void
  /** hour of day for the routine section, 7..22 */
  hour: number
  setHour: (h: number) => void
  lines: CartLine[]
  /** both return the ms until the flying product lands in the Bag (0 if it doesn't fly) */
  addProduct: (id: string) => number
  addRoutine: (c: ConcernId, plan?: Plan, o?: RoutineOpts) => number
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  count: number
  subtotal: number
  cartOpen: boolean
  setCartOpen: (o: boolean) => void
  /** increments on every add, drives the badge pulse */
  pulse: number
  /** the guided Skin Consult overlay */
  consult: ConsultOpen | null
  openConsult: (o?: ConsultOpen) => void
  closeConsult: () => void
}

/** How the consult opens: optionally with a concern already picked (from a hero), or straight to the saved result. */
export interface ConsultOpen {
  concern?: ConcernId
  results?: boolean
  /** product id when opened from a product: its serum drops onto the first photo */
  product?: string
}

const Ctx = createContext<Store | null>(null)
const KEY = 'skinorder.cart.v1'

export function linePrice(l: CartLine) {
  return l.kind === 'product' ? productById(l.productId).price : routineSummary(l.concern, l.plan, l.fit).box
}

/** Product ids from before the Skinorder line, mapped to the product that now fills the same step. */
const RENAMED: Record<string, string> = {
  'krave-matcha': 'so-cleanser',
  'pc-bha': 'so-exfoliant',
  'pc-c15': 'so-brightening',
  'byoma-serum': 'so-hydrating',
  'drjart-cicapair': 'so-soothing',
  'byoma-gel': 'so-gel-cream',
  'drjart-ceramidin': 'so-cream',
  'sg-unseen': 'so-sunscreen',
}

/** Keeps a bag saved under the old catalogue: old ids move to their new product (quantities merge if
 *  both were in the bag); only ids with no match at all are dropped, so productById never throws. */
export function migrate(lines: CartLine[]): CartLine[] {
  const out: CartLine[] = []
  for (const l of lines) {
    if (l.kind !== 'product') { out.push(l); continue }
    const id = RENAMED[l.productId] ?? l.productId
    if (!PRODUCTS.some((p) => p.id === id)) continue
    const key = 'p:' + id
    const hit = out.find((o) => o.key === key)
    if (hit) hit.qty += l.qty
    else out.push({ ...l, key, productId: id })
  }
  return out
}

function load(): CartLine[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? migrate(JSON.parse(raw) as CartLine[]) : []
  } catch {
    return []
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [concern, setConcern] = useState<ConcernId>('breakouts')
  const [picked, setPicked] = useState<ConcernId | null>(null)
  const [shop, setShop] = useState<ShopFilter>({ step: 'all', brand: 'all' })
  const [hour, setHour] = useState(8)
  const [lines, setLines] = useState<CartLine[]>(load)
  const [cartOpen, setCartOpen] = useState(false)
  const [pulse, setPulse] = useState(0)
  const [consult, setConsult] = useState<ConsultOpen | null>(() => (location.hash === '#consult' ? {} : null))

  // The consult lives at #consult so the browser Back button closes it.
  useEffect(() => {
    const on = () => {
      if (location.hash !== '#consult') pushed.current = false
      setConsult((c) => (location.hash === '#consult' ? (c ?? {}) : null))
    }
    window.addEventListener('popstate', on)
    return () => window.removeEventListener('popstate', on)
  }, [])
  const pushed = useRef(false)
  const openConsult = useCallback((o: ConsultOpen = {}) => {
    if (location.hash !== '#consult') {
      history.pushState(null, '', '#consult')
      pushed.current = true
    }
    setCartOpen(false)
    setConsult(o)
  }, [])
  const closeConsult = useCallback(() => {
    setConsult(null)
    if (location.hash !== '#consult') return
    if (pushed.current) history.back()
    else history.replaceState(null, '', location.pathname + location.search)
    pushed.current = false
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines))
    } catch {
      /* storage unavailable: cart still works for this visit */
    }
  }, [lines])

  const addProduct = useCallback((id: string) => {
    setLines((ls) => {
      const key = 'p:' + id
      const hit = ls.find((l) => l.key === key)
      return hit ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key, kind: 'product', productId: id, qty: 1 }]
    })
    setPulse((p) => p + 1)
    return flyToBag([productById(id).img])
  }, [])

  const addRoutine = useCallback((c: ConcernId, plan: Plan = 'both', o: RoutineOpts = {}) => {
    setLines((ls) => {
      const key = routineKey(c, plan, o)
      const hit = ls.find((l) => l.key === key)
      return hit ? ls.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key, kind: 'routine', concern: c, plan, ...o, qty: 1 }]
    })
    setPulse((p) => p + 1)
    return flyToBag(routineSummary(c, plan, o.fit).products.map((p) => p.img))
  }, [])

  const setQty = useCallback((key: string, qty: number) => {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty } : l))))
  }, [])
  const remove = useCallback((key: string) => setLines((ls) => ls.filter((l) => l.key !== key)), [])

  const value = useMemo<Store>(() => {
    const count = lines.reduce((s, l) => s + (l.kind === 'routine' ? routineSummary(l.concern, l.plan, l.fit).count : 1) * l.qty, 0)
    const subtotal = round2(lines.reduce((s, l) => s + linePrice(l) * l.qty, 0))
    return { picked, setPicked, shop, setShop, concern, setConcern, hour, setHour, lines, addProduct, addRoutine, setQty, remove, count, subtotal, cartOpen, setCartOpen, pulse, consult, openConsult, closeConsult }
  }, [picked, shop, concern, hour, lines, addProduct, addRoutine, setQty, remove, cartOpen, pulse, consult, openConsult, closeConsult])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
}
