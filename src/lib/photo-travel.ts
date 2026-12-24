import { calm } from '#/lib/motion'

/**
 * A product's photo goes with the buyer from page to page: the card's photo grows into the product page and goes back to
 * its place on Back; a photo bought from a card lands on its line at checkout. It is the browser's View Transitions through
 * the router (src/router.tsx), so the page itself changes exactly when it did before; a browser without them simply
 * changes page. The looks are in motion/shop.css.
 */
type Trip = { kind: 'open' | 'close' | 'buy'; id: string; nth: number; el: HTMLElement; line?: string }

/** The photo under the buyer's finger, until the page changes. */
let held: { el: HTMLElement; id: string; to: string; line?: string } | null = null
let trip: Trip | null = null
/** Where the open product's photo came from: the same product can sit in Top picks and in the grid. */
let home = { id: '', nth: 0 }

const NAME = 'photo'
const cards = (id: string) => [...document.querySelectorAll<HTMLElement>(`[data-card="${CSS.escape(id)}"]`)]
/** Enough of it is on the screen for the eye to follow it. */
const seen = (el: Element | null | undefined) => {
  const r = el?.getBoundingClientRect()
  return !!r && r.width > 0 && Math.min(r.bottom, innerHeight) - Math.max(r.top, 64) > r.height * 0.2 && r.left < innerWidth - 20 && r.right > 20
}

/** Called on the tap: `to` is the end of the address it leads to. */
export function carryPhoto(el: HTMLElement | null, id: string, to: string) {
  held = el && { el, id, to }
}
/** The bag line the held photo will be on (a size chosen after the tap on Buy). */
export function carryTo(line: string) {
  if (held) held.line = line
}

/** The router asks for each change of page whether something travels: its name, or false for a plain change. */
export function pageChange({ fromLocation, toLocation }: { fromLocation?: { pathname: string }; toLocation: { pathname: string } }): string[] | false {
  const from = fromLocation?.pathname ?? ''
  const to = toLocation.pathname
  const hand = held
  held = null
  // The buyer turned round before the last page arrived: its photo is let go.
  trip?.el.style.removeProperty('view-transition-name')
  trip = null
  if (from === to || calm() || document.hidden) return false
  if (hand && decodeURI(to).endsWith(`/${hand.to}`)) {
    if (!hand.el.isConnected || !seen(hand.el)) return false
    trip = { kind: hand.line ? 'buy' : 'open', id: hand.id, nth: cards(hand.id).indexOf(hand.el), el: hand.el, line: hand.line }
    if (trip.kind === 'open') home = { id: trip.id, nth: Math.max(0, trip.nth) }
  } else {
    const photo = document.querySelector<HTMLElement>('[data-hero]')
    if (!photo || !seen(photo) || /\/(checkout|book|b)(\/|$)/.test(to)) return false
    const id = photo.dataset.hero!
    trip = { kind: 'close', id, nth: home.id === id ? home.nth : 0, el: photo }
  }
  trip.el.style.setProperty('view-transition-name', NAME)
  // Out of a sheet the bar and the capsule stay under it: nothing may come up through the sheet as it leaves.
  return [`photo-${trip.kind}`, ...(trip.el.closest('.sheet-frame') ? [] : ['shop-bars'])]
}

/** The new page stands (and is scrolled to its place): the photo's end is there to be named. */
export function photoArrives() {
  const at = trip
  trip = null
  if (!at) return
  at.el.style.removeProperty('view-transition-name')
  if (name(at) || at.kind !== 'buy') return
  // Checkout reads the bag from the phone a moment after it is drawn: its line comes just before the browser looks.
  const eye = new MutationObserver(() => name(at) && eye.disconnect())
  eye.observe(document.body, { childList: true, subtree: true })
  setTimeout(() => eye.disconnect(), 200)
}

function name(at: Trip) {
  let goal: HTMLElement | null | undefined
  if (at.kind === 'close') {
    const all = cards(at.id)
    goal = seen(all[at.nth]) ? all[at.nth] : all.find(seen)
  } else if (at.kind === 'buy') goal = [...document.querySelectorAll<HTMLElement>('[data-line]')].find((x) => x.dataset.line === at.line && seen(x))?.querySelector('img')
  else goal = document.querySelector<HTMLElement>('[data-hero]')
  if (!goal) return false
  if (at.kind === 'open') {
    // The large photo may still be on its way: the small one the card just showed stands in for it.
    const big = goal.querySelector('img')
    const small = at.el.querySelector('img')?.currentSrc
    if (big && small && !big.complete) big.style.background = `url("${small}") center / cover`
  }
  goal.style.setProperty('view-transition-name', NAME)
  setTimeout(() => goal.style.removeProperty('view-transition-name'), 900)
  return true
}

/** For the router: only where the browser can tell one page change from another, so no other page ever fades. */
export const photosTravel = () => typeof document !== 'undefined' && 'startViewTransition' in document && !!window.CSS?.supports?.('selector(:active-view-transition-type(a))')
