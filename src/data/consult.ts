/**
 * The Skin Consult: four questions that lead to one routine.
 * Products always come from the same catalog logic as the rest of the site:
 *   concern → the Treat product, time of day → which half of the routine,
 *   skin feel → moisturiser texture (tight keeps the richer cream, shiny keeps the light gel).
 * Sensitivity changes how to start (reason + tip), never which active you get: each active
 * is matched to the concern you chose, so swapping it would no longer answer your question.
 * General guidance only, not medical advice.
 */
import { type ConcernId, type Daypart, type Fit, type Plan, type Product, type StepId } from './catalog'

export type Feel = 'tight' | 'shiny' | 'tzone' | 'flushed' | 'comfortable' | 'changes'
export type Reacts = 'rarely' | 'sometimes' | 'often'

export interface Answers {
  feel?: Feel
  concern?: ConcernId
  reacts?: Reacts
  time?: Plan
}
export type QuestionId = keyof Answers

export interface Option<V extends string = string> {
  value: V
  label: string
  sub: string
}

export interface Question {
  id: QuestionId
  step: StepId // which step colour the question wears
  eyebrow: string
  title: string
  /** short label for the answers rail */
  short: string
  img: string
  imgAlt: string
  options: Option[]
}

export const QUESTIONS: Question[] = [
  {
    id: 'feel',
    step: 'cleanse',
    eyebrow: 'Your skin',
    title: 'How does your skin feel by midday?',
    short: 'Feels',
    img: 's/d-skin',
    imgAlt: 'Close-up of a face resting on one hand, freckles and pores visible',
    options: [
      { value: 'tight', label: 'Tight or dry', sub: 'Especially after washing' },
      { value: 'shiny', label: 'Shiny all over', sub: 'Oil shows by lunch' },
      { value: 'tzone', label: 'Shiny in the T-zone', sub: 'Forehead and nose, dry elsewhere' },
      { value: 'flushed', label: 'Warm or flushed', sub: 'Goes pink easily' },
      { value: 'comfortable', label: 'Comfortable', sub: 'Nothing stands out' },
      { value: 'changes', label: 'It changes', sub: 'Depends on the week' },
    ],
  },
  {
    id: 'concern',
    step: 'treat',
    eyebrow: 'Your focus',
    title: 'What would you change first?',
    short: 'Focus',
    img: 's/d-glow',
    imgAlt: 'Close portrait, light on cheekbone and lips',
    options: [
      { value: 'breakouts', label: 'Breakouts', sub: 'Clogged pores, spots that come back' },
      { value: 'dullness', label: 'Dullness', sub: 'Skin looks tired and flat' },
      { value: 'dryness', label: 'Dryness', sub: 'Rough, tight or flaky patches' },
      { value: 'redness', label: 'Redness', sub: 'Visible redness that lingers' },
    ],
  },
  {
    id: 'reacts',
    step: 'hydrate',
    eyebrow: 'Your comfort',
    title: 'When you try something new, your skin…',
    short: 'New products',
    img: 's/d-neck',
    imgAlt: 'Soft focus on cheek, jaw and neck',
    options: [
      { value: 'rarely', label: 'Takes it in its stride', sub: 'Rarely reacts' },
      { value: 'sometimes', label: 'Sometimes protests', sub: 'A little tingling, now and then' },
      { value: 'often', label: 'Often reacts', sub: 'Redness or stinging is common' },
    ],
  },
  {
    id: 'time',
    step: 'protect',
    eyebrow: 'Your day',
    title: 'When do you have time for your skin?',
    short: 'Routine',
    img: 's/d-profile',
    imgAlt: 'Profile with eyes closed, low sun from behind',
    options: [
      { value: 'both', label: 'Morning and night', sub: 'The full routine' },
      { value: 'am', label: 'Mostly mornings', sub: 'Four steps, ending in SPF' },
      { value: 'pm', label: 'Mostly nights', sub: 'Three steps before bed' },
    ],
  },
]

/** A gentle nudge in question 2, based on question 1. Shown as "Fits your answer", never auto-picked. */
export const SUGGEST: Record<Feel, ConcernId | null> = {
  tight: 'dryness',
  shiny: 'breakouts',
  tzone: 'breakouts',
  flushed: 'redness',
  comfortable: 'dullness',
  changes: null,
}

export const isComplete = (a: Answers): a is Required<Answers> => !!(a.feel && a.concern && a.reacts && a.time)

export const label = (q: QuestionId, v: string | undefined) =>
  QUESTIONS.find((x) => x.id === q)!.options.find((o) => o.value === v)?.label ?? ''

/**
 * Moisturiser texture from skin feel, only when it changes the routine you chose:
 * tight skin keeps the richer cream in the morning too; shiny skin keeps the light gel at night too.
 */
export function fitFor(a: Required<Answers>): Fit | undefined {
  if (a.feel === 'tight' && a.time !== 'pm') return 'rich'
  if ((a.feel === 'shiny' || a.feel === 'tzone') && a.time !== 'am') return 'light'
  return undefined
}

/** One line on what your answers changed, shown above the steps. */
export function fitNote(a: Required<Answers>): string | null {
  const fit = fitFor(a)
  if (fit === 'rich') return 'Your skin feels tight by midday, so the richer cream replaces the light gel in the morning.'
  if (fit === 'light') return 'Your skin gets shiny, so the light gel replaces the heavier night cream.'
  return null
}

/** Why this product is in *your* routine. */
export function whyFor(p: Product, a: Required<Answers>, part: Daypart): string {
  switch (p.step) {
    case 'cleanse':
      if (a.feel === 'tight') return 'Non-stripping, so washing never adds to the tightness.'
      if (a.feel === 'shiny' || a.feel === 'tzone') return "Lifts the day's oil without leaving skin squeaky."
      if (a.reacts === 'often' || a.feel === 'flushed') return 'A gentle, low-fuss start for skin that reacts easily.'
      return 'A gentle start that leaves skin ready for the next step.'
    case 'treat':
      // the brand's own positioning, matched to the focus you picked (no new claims)
      return `You picked ${label('concern', a.concern).toLowerCase()}. ${p.forLine}: ${p.quote.charAt(0).toLowerCase() + p.quote.slice(1)}.`
    case 'hydrate':
      if (part === 'am') {
        if (p.slot === 'pm') return 'Your skin feels tight, so the richer cream stays on in the morning too.'
        return a.feel === 'shiny' || a.feel === 'tzone' ? 'A gel texture that stays light on oily skin.' : 'Light enough to sit under sunscreen.'
      }
      if (p.slot === 'am') return 'Your skin gets shiny, so the light gel stays on at night too.'
      return a.feel === 'tight' ? 'Richer, to keep tight skin comfortable overnight.' : 'Richer, to close the night routine.'
    case 'protect':
      return 'Every morning, last step, even when it’s cloudy.'
  }
}

/** How to start, based on how the skin reacts. General guidance only. */
export function tipFor(p: Product, a: Required<Answers>): string | null {
  if (p.step === 'treat') {
    if (a.reacts === 'often') return 'Patch-test first, then start every other day.'
    if (a.reacts === 'sometimes') return 'Start every other day for the first two weeks.'
    return 'New to it? Ease in over the first week.'
  }
  if (p.step === 'protect') return 'Reapply when you are outdoors for long stretches.'
  return null
}

const KEY = 'skinorder.consult.v1'
export function loadAnswers(): Answers {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') as Answers
  } catch {
    return {}
  }
}
export function saveAnswers(a: Answers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(a))
  } catch {
    /* no storage: answers last for this visit */
  }
}
