/**
 * Single source of truth for brands, products, prices and routines.
 * Product names, sizes and prices verified on official US brand sites on 2026-12-15.
 * Positioning lines paraphrase / quote the brand's own wording only. No invented claims.
 */

export type StepId = 'cleanse' | 'treat' | 'hydrate' | 'protect'
export type ConcernId = 'breakouts' | 'dullness' | 'dryness' | 'redness'
export type BrandId = 'krave' | 'paulas' | 'byoma' | 'drjart' | 'supergoop'

export interface Step {
  id: StepId
  n: number
  name: string
  line: string
  when: string
}

export const STEPS: Step[] = [
  { id: 'cleanse', n: 1, name: 'Cleanse', line: 'Takes off the day (or the night).', when: 'Morning and night' },
  { id: 'treat', n: 2, name: 'Treat', line: 'The one step that changes with your skin.', when: 'Morning and night' },
  { id: 'hydrate', n: 3, name: 'Hydrate', line: 'Lighter in the morning, richer at night.', when: 'Morning and night' },
  { id: 'protect', n: 4, name: 'Protect', line: "Every morning, last step, even when it's cloudy.", when: 'Every morning' },
]

export interface Brand {
  id: BrandId
  name: string
  line: string
  site: string
}

export const BRANDS: Brand[] = [
  { id: 'krave', name: 'KraveBeauty', line: 'A small line built around slower, simpler skincare.', site: 'https://kravebeauty.com' },
  { id: 'paulas', name: "Paula's Choice", line: 'Research-led treatments, each with one clear job.', site: 'https://www.paulaschoice.com' },
  { id: 'byoma', name: 'BYOMA', line: 'Barrier-focused basics built on a tri-ceramide complex.', site: 'https://byoma.com' },
  { id: 'drjart', name: 'Dr.Jart+', line: 'Korean skincare focused on the skin barrier.', site: 'https://www.drjart.com' },
  { id: 'supergoop', name: 'Supergoop!', line: 'A sunscreen brand built around everyday SPF.', site: 'https://supergoop.com' },
]

export interface Product {
  id: string
  brand: BrandId
  name: string
  short: string
  size: string
  price: number
  step: StepId
  /** for Treat products: which concern it is positioned for */
  concern?: ConcernId
  /** for Hydrate: AM (light) or PM (rich) */
  slot?: 'am' | 'pm'
  forLine: string
  quote: string
  texture: 'gel' | 'serum' | 'cream' | 'lotion' | 'liquid'
  img: string
  url: string
}

export const PRODUCTS: Product[] = [
  {
    id: 'krave-matcha',
    brand: 'krave',
    name: 'Matcha Hemp Hydrating Cleanser',
    short: 'Matcha Hemp Cleanser',
    size: '120 mL',
    price: 16,
    step: 'cleanse',
    forLine: 'For every routine, morning and night',
    quote: 'Gentle, non-stripping cleanser',
    texture: 'gel',
    img: 'p/krave-cleanser',
    url: 'https://kravebeauty.com/products/matcha-hemp-hydrating-cleanser',
  },
  {
    id: 'pc-bha',
    brand: 'paulas',
    name: 'Skin Perfecting 2% BHA Liquid Exfoliant',
    short: '2% BHA Liquid Exfoliant',
    size: '118 mL',
    price: 37,
    step: 'treat',
    concern: 'breakouts',
    forLine: 'For breakout-prone skin',
    quote: 'Unclogs pores and controls oil',
    texture: 'liquid',
    img: 'p/pc-bha',
    url: 'https://www.paulaschoice.com/skin-perfecting-2pct-bha-liquid-exfoliant/201.html',
  },
  {
    id: 'pc-c15',
    brand: 'paulas',
    name: 'C15 Brightening Super Booster',
    short: 'C15 Super Booster',
    size: '20 mL',
    price: 59,
    step: 'treat',
    concern: 'dullness',
    forLine: 'For dull skin',
    quote: 'Instantly and visibly brightens skin',
    texture: 'serum',
    img: 'p/pc-c15',
    url: 'https://www.paulaschoice.com/c15-brightening-super-booster/808.html',
  },
  {
    id: 'byoma-serum',
    brand: 'byoma',
    name: 'Hydrating Serum',
    short: 'Hydrating Serum',
    size: '40 mL',
    price: 16.99,
    step: 'treat',
    concern: 'dryness',
    forLine: 'For dry skin',
    quote: 'Ultra-lightweight, moisture-boosting serum',
    texture: 'serum',
    img: 'p/byoma-serum',
    url: 'https://byoma.com/products/hydrating-serum-copy',
  },
  {
    id: 'drjart-cicapair',
    brand: 'drjart',
    name: 'Cicapair™ Intensive Soothing Repair Serum',
    short: 'Cicapair™ Serum',
    size: '30 mL',
    price: 54,
    step: 'treat',
    concern: 'redness',
    forLine: 'For visible redness',
    quote: 'Suitable for sensitive skin',
    texture: 'serum',
    img: 'p/drjart-cicapair',
    url: 'https://www.drjart.com/product/55587/122402/serums-eye-creams/cicapairtm-sensitive-skin-korean-face-serum-for-redness-and-barrier-repair',
  },
  {
    id: 'byoma-gel',
    brand: 'byoma',
    name: 'Moisturising Gel Cream',
    short: 'Moisturising Gel Cream',
    size: '50 mL',
    price: 14.99,
    step: 'hydrate',
    slot: 'am',
    forLine: 'Lighter, for the morning',
    quote: 'Lightweight daily moisturiser',
    texture: 'gel',
    img: 'p/byoma-gel',
    url: 'https://byoma.com/products/moisturizing-gel-cream',
  },
  {
    id: 'drjart-ceramidin',
    brand: 'drjart',
    name: 'Ceramidin™ Skin Barrier Moisturizing Cream',
    short: 'Ceramidin™ Cream',
    size: '50 mL',
    price: 52,
    step: 'hydrate',
    slot: 'pm',
    forLine: 'Richer, for the night',
    quote: 'Fast-absorbing, cushiony moisturizing cream',
    texture: 'cream',
    img: 'p/drjart-ceramidin',
    url: 'https://www.drjart.com/product/28258/111504/moisturizers/ceramidintm-skin-barrier-korean-moisturizing-face-cream',
  },
  {
    id: 'sg-unseen',
    brand: 'supergoop',
    name: 'Unseen Sunscreen SPF 50',
    short: 'Unseen Sunscreen SPF 50',
    size: '50 mL',
    price: 38,
    step: 'protect',
    forLine: 'Every morning, last step',
    quote: 'Weightless, scentless sunscreen',
    texture: 'lotion',
    img: 'p/supergoop-unseen',
    url: 'https://supergoop.com/products/unseen-sunscreen-spf-50',
  },
]

export interface Concern {
  id: ConcernId
  name: string
  forLine: string
}

export const CONCERNS: Concern[] = [
  { id: 'breakouts', name: 'Breakouts', forLine: 'for breakout-prone skin' },
  { id: 'dullness', name: 'Dullness', forLine: 'for dull skin' },
  { id: 'dryness', name: 'Dryness', forLine: 'for dry skin' },
  { id: 'redness', name: 'Redness', forLine: 'for visible redness' },
]

export const productById = (id: string) => {
  const p = PRODUCTS.find((x) => x.id === id)
  if (!p) throw new Error(`Unknown product ${id}`)
  return p
}
export const brandById = (id: BrandId) => BRANDS.find((b) => b.id === id)!
export const stepById = (id: StepId) => STEPS.find((s) => s.id === id)!

export type Daypart = 'am' | 'pm'

export interface RoutineStep {
  step: Step
  product: Product | null
}

/**
 * Moisturiser texture from the Skin Consult. Default: light gel in the morning, richer cream at night.
 * 'rich' (skin feels tight) keeps the cream morning and night; 'light' (skin gets shiny) keeps the gel both times.
 */
export type Fit = 'rich' | 'light'

/** AM: cleanse → treat → hydrate (light) → protect. PM: cleanse → treat → hydrate (rich). */
export function buildRoutine(concern: ConcernId, part: Daypart, fit?: Fit): RoutineStep[] {
  const treat = PRODUCTS.find((p) => p.step === 'treat' && p.concern === concern)!
  const slot: Daypart = fit === 'rich' ? 'pm' : fit === 'light' ? 'am' : part
  const hydrate = PRODUCTS.find((p) => p.step === 'hydrate' && p.slot === slot)!
  return [
    { step: stepById('cleanse'), product: productById('krave-matcha') },
    { step: stepById('treat'), product: treat },
    { step: stepById('hydrate'), product: hydrate },
    { step: stepById('protect'), product: part === 'am' ? productById('sg-unseen') : null },
  ]
}

/** Which half of the day a routine box covers. */
export type Plan = 'both' | 'am' | 'pm'
export const PLAN_LABEL: Record<Plan, string> = { both: 'AM + PM', am: 'Morning', pm: 'Night' }
const planParts = (plan: Plan): Daypart[] => (plan === 'both' ? ['am', 'pm'] : [plan])

/** Every unique product needed for the routine, in step order. */
export function routineProducts(concern: ConcernId, plan: Plan = 'both', fit?: Fit): Product[] {
  const ids = new Set<string>()
  for (const part of planParts(plan)) for (const s of buildRoutine(concern, part, fit)) if (s.product) ids.add(s.product.id)
  const order = STEPS.map((x) => x.id)
  return [...ids].map(productById).sort((a, b) => order.indexOf(a.step) - order.indexOf(b.step))
}

/** Routine box: demo concept, 10% off the real total. */
export const BOX_DISCOUNT = 0.1
export function routineSummary(concern: ConcernId, plan: Plan = 'both', fit?: Fit) {
  const products = routineProducts(concern, plan, fit)
  const total = round2(products.reduce((s, p) => s + p.price, 0))
  const box = round2(total * (1 - BOX_DISCOUNT))
  const brands = new Set(products.map((p) => p.brand)).size
  return { products, total, box, brands, count: products.length }
}

export const FREE_SHIPPING = 80

export function round2(n: number) {
  return Math.round(n * 100) / 100
}
export function money(n: number) {
  return '$' + (Number.isInteger(n) ? String(n) : n.toFixed(2))
}
