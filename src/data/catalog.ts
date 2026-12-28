/**
 * Single source of truth for the Skinorder line, prices and routines.
 * Skinorder is a fictional private-label brand (portfolio project): eight products, one per job.
 * Prices and sizes carried over from the earlier catalogue; descriptions say what each product is,
 * with no ingredient, SPF or results claims.
 */

export type StepId = 'cleanse' | 'treat' | 'hydrate' | 'protect'
export type ConcernId = 'breakouts' | 'dullness' | 'dryness' | 'redness'
export type BrandId = 'skinorder'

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
  { id: 'skinorder', name: 'Skinorder', line: 'Our own line: eight products, one clear job each.', site: '' },
]

export interface Product {
  id: string
  brand: BrandId
  name: string
  short: string
  /** one plain sentence on what it does (Skin Consult result) */
  desc: string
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
    id: 'so-cleanser',
    brand: 'skinorder',
    name: 'Gel Cleanser',
    short: 'Gel Cleanser',
    desc: 'Cleans gently without drying your skin.',
    size: '120 mL',
    price: 16,
    step: 'cleanse',
    forLine: 'For every routine, morning and night',
    quote: 'A gentle gel cleanser for every routine',
    texture: 'gel',
    img: 'p/so-cleanser',
    url: '#shelf',
  },
  {
    id: 'so-exfoliant',
    brand: 'skinorder',
    name: 'Liquid Exfoliant',
    short: 'Liquid Exfoliant',
    desc: 'Clears pores and smooths uneven texture.',
    size: '118 mL',
    price: 37,
    step: 'treat',
    concern: 'breakouts',
    forLine: 'For breakout-prone skin',
    quote: 'A leave-on liquid exfoliant',
    texture: 'liquid',
    img: 'p/so-exfoliant',
    url: '#shelf',
  },
  {
    id: 'so-brightening',
    brand: 'skinorder',
    name: 'Brightening Serum',
    short: 'Brightening Serum',
    desc: 'Evens out tone for a brighter look.',
    size: '20 mL',
    price: 59,
    step: 'treat',
    concern: 'dullness',
    forLine: 'For dull skin',
    quote: 'A concentrated brightening serum',
    texture: 'serum',
    img: 'p/so-brightening',
    url: '#shelf',
  },
  {
    id: 'so-hydrating',
    brand: 'skinorder',
    name: 'Hydrating Serum',
    short: 'Hydrating Serum',
    desc: 'Adds light moisture under your cream.',
    size: '40 mL',
    price: 16.99,
    step: 'treat',
    concern: 'dryness',
    forLine: 'For dry skin',
    quote: 'A lightweight hydrating serum',
    texture: 'serum',
    img: 'p/so-hydrating',
    url: '#shelf',
  },
  {
    id: 'so-soothing',
    brand: 'skinorder',
    name: 'Soothing Serum',
    short: 'Soothing Serum',
    desc: 'Calms skin that reddens easily.',
    size: '30 mL',
    price: 54,
    step: 'treat',
    concern: 'redness',
    forLine: 'For visible redness',
    quote: 'A soothing serum for skin that reacts easily',
    texture: 'serum',
    img: 'p/so-soothing',
    url: '#shelf',
  },
  {
    id: 'so-gel-cream',
    brand: 'skinorder',
    name: 'Gel Cream',
    short: 'Gel Cream',
    desc: 'Light moisture that sinks in quickly.',
    size: '50 mL',
    price: 14.99,
    step: 'hydrate',
    slot: 'am',
    forLine: 'Lighter, for the morning',
    quote: 'A light gel moisturiser',
    texture: 'gel',
    img: 'p/so-gel-cream',
    url: '#shelf',
  },
  {
    id: 'so-cream',
    brand: 'skinorder',
    name: 'Moisturising Cream',
    short: 'Moisturising Cream',
    desc: 'Rich moisture that keeps skin comfortable.',
    size: '50 mL',
    price: 52,
    step: 'hydrate',
    slot: 'pm',
    forLine: 'Richer, for the night',
    quote: 'A richer cream to close the day',
    texture: 'cream',
    img: 'p/so-cream',
    url: '#shelf',
  },
  {
    id: 'so-sunscreen',
    brand: 'skinorder',
    name: 'Daily Sunscreen',
    short: 'Daily Sunscreen',
    desc: 'Light protection from everyday sun.',
    size: '50 mL',
    price: 38,
    step: 'protect',
    forLine: 'Every morning, last step',
    quote: 'A light daily sunscreen',
    texture: 'lotion',
    img: 'p/so-sunscreen',
    url: '#shelf',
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
    { step: stepById('cleanse'), product: productById('so-cleanser') },
    { step: stepById('treat'), product: treat },
    { step: stepById('hydrate'), product: hydrate },
    { step: stepById('protect'), product: part === 'am' ? productById('so-sunscreen') : null },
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
