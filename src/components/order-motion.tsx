import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { carry, px, smooth } from '#/components/shop-motion'
import { calm, play } from '#/lib/motion'

/** Movement at checkout and on the order's page: paper that folds, a coupon cut out, a receipt that prints. See shop-motion.tsx. */

/* ---------- The checkout's paper ---------- */

/**
 * Checkout closes up like paper: a line taken out of the bag folds in half and away, and everything under it comes up by
 * just as much; a discount's row opens the receipt by its own height. Parts carry data-part (a name) and are moved from
 * where they stood; a line that is gone (data-line) is folded. `state` names what is on the page: a change is the moment.
 */
export function useFold(root: RefObject<HTMLElement | null>, state: string) {
  const last = useRef(state)
  const before = useRef<Map<string, { y: number; h: number; el: HTMLElement; list: HTMLElement | null }> | null>(null)
  if (last.current !== state && root.current && !before.current) before.current = parts(root.current)
  useLayoutEffect(() => {
    const was = before.current
    before.current = null
    last.current = state
    const el = root.current
    if (!was || !el || calm() || document.hidden) return
    const now = parts(el)
    const o = { duration: 420, easing: 'linear' }
    for (const [name, a] of was) if (!now.has(name) && a.el.dataset.line && a.list?.isConnected) foldAway(a.el, a.list, a.y - a.list.getBoundingClientRect().top, a.h, o)
    // How far each part has to come. One inside another only makes up the difference; data-hold keeps a part's lower edge.
    const far = (name: string) => {
      const a = was.get(name)
      const b = now.get(name)
      return a && b ? a.y - b.y + (b.el.dataset.hold != null ? a.h - b.h : 0) : 0
    }
    for (const [name, b] of now) {
      if (b.el.dataset.paper || !was.has(name)) continue
      const over = b.el.parentElement?.closest<HTMLElement>('[data-part]')?.dataset.part
      const dy = far(name) - (over ? far(over) : 0)
      if (Math.abs(dy) > 0.5) play(b.el, FOLD.map((e, i) => ({ transform: `translateY(${px(dy * (1 - e))})`, offset: i / (FOLD.length - 1) })), o)
      const more = b.el.dataset.hold != null ? b.h - was.get(name)!.h : 0
      if (more > 0.5) {
        // Taller by a row: the top edge stays where it is, and the row shows only what has come out from under the one above.
        const show = (el: HTMLElement, rest: string) => play(el, FOLD.map((e, i) => ({ clipPath: `inset(${px(more * (1 - e))} ${rest})`, offset: i / (FOLD.length - 1) })), o)
        show(b.el, '-1px -12px round 20px 20px 0 0')
        for (const [key, row] of now) if (!was.has(key) && b.el.contains(row.el)) show(row.el, '0 0')
      } else if (more < -0.5) {
        // Shorter by a row: the paper it loses is still there, and closes with the rest.
        const lid = document.createElement('div')
        lid.className = 'paper-lid'
        lid.style.top = px(more)
        lid.style.height = px(24 - more)
        b.el.insertBefore(lid, b.el.firstChild)
        play(lid, FOLD.map((e, i) => ({ transform: `translateY(${px(-more * e)})`, offset: i / (FOLD.length - 1) })), { ...o, fill: 'both' })
        setTimeout(() => lid.remove(), o.duration)
      }
    }
    // The card's white comes up with its last line: the paper it loses is stood in for while it closes.
    for (const box of el.querySelectorAll<HTMLElement>('[data-paper]')) {
      const old = was.get(`paper:${box.dataset.paper}`)
      const lost = old ? old.h - box.offsetHeight : 0
      if (lost < 1 || !box.offsetHeight) continue
      const sheet = document.createElement('div')
      sheet.className = 'paper-rest'
      sheet.style.height = px(lost + 24)
      box.parentElement!.insertBefore(sheet, box)
      sheet.style.top = px(box.offsetTop + box.offsetHeight - 24)
      sheet.style.left = px(box.offsetLeft)
      sheet.style.width = px(box.offsetWidth)
      play(sheet, FOLD.map((e, i) => ({ transform: `translateY(${px(-lost * e)})`, offset: i / (FOLD.length - 1) })), { ...o, fill: 'both' })
      box.classList.add('folding')
      // The card's own corners come back while the last few pixels close.
      setTimeout(() => box.classList.remove('folding'), o.duration * 0.78)
      setTimeout(() => sheet.remove(), o.duration)
    }
  }, [root, state])
}

/** How far closed the paper is, in even steps of time. The fold and what moves up behind it read the same list. */
const FOLD = Array.from({ length: 15 }, (_, i) => 1 - (1 - smooth((i / 14) ** 0.8)) ** 1.35)

function parts(root: HTMLElement) {
  const map = new Map<string, { y: number; h: number; el: HTMLElement; list: HTMLElement | null }>()
  for (const el of root.querySelectorAll<HTMLElement>('[data-part], [data-line], [data-paper]')) {
    if (!el.getClientRects().length) continue
    const r = el.getBoundingClientRect()
    const d = el.dataset
    map.set(d.paper ? `paper:${d.paper}` : d.line ? `line:${d.line}` : d.part!, { y: r.top, h: r.height, el, list: el.parentElement })
  }
  return map
}

function foldAway(line: HTMLElement, list: HTMLElement, top: number, h: number, o: KeyframeAnimationOptions) {
  const ghost = document.createElement('div')
  ghost.className = 'fold'
  ghost.inert = true
  ghost.setAttribute('aria-hidden', 'true')
  ghost.style.top = px(top)
  ghost.style.height = px(h)
  for (const low of [false, true]) {
    const half = document.createElement('div')
    half.className = 'fold-half'
    half.style.height = px(h / 2)
    const copy = line.cloneNode(true) as HTMLElement
    copy.removeAttribute('data-line')
    copy.style.height = px(h)
    if (low) copy.style.marginTop = px(-h / 2)
    half.appendChild(copy)
    ghost.appendChild(half)
    play(
      half,
      FOLD.map((e, i) => {
        // Each half leans until it is as short as the paper is closed; the lower one hangs from the crease.
        const lean = Math.acos(Math.max(0, 1 - e)) * (180 / Math.PI)
        return { transform: `translateY(${px(low ? (-h / 2) * e : 0)}) perspective(760px) rotateX(${(low ? lean : -lean).toFixed(1)}deg)`, offset: i / (FOLD.length - 1) }
      }),
      { ...o, fill: 'both' },
    )
    play(half, [{ opacity: 0 }, { opacity: 0.16 }], { ...o, pseudoElement: '::after', fill: 'both' })
  }
  // First in the list: last, it would give the real last line a hairline under it.
  list.insertBefore(ghost, list.firstChild)
  setTimeout(() => ghost.remove(), Number(o.duration))
}

/* ---------- The order's paper ---------- */

let placed = ''
/** Checkout says so just before it opens the order's page: that page's paper feeds out, this once. */
export const orderPlaced = (code: string) => {
  placed = code
}
/** Whether this page is the order placed a moment ago. Never true again after the page has gone or been reloaded. */
export function useJustPlaced(code: string) {
  const [is] = useState(() => placed === code)
  useEffect(() => {
    const id = setTimeout(() => {
      placed = ''
    }, 1200)
    return () => clearTimeout(id)
  }, [])
  return is
}

/** One pull after the other, short ones first; `ms` of it feeding, then a breath, then the tear. */
const FEED = 720
const TEAR = 800
const PAPER = 1080

/**
 * Paper comes out line by line, stops, and is torn off. `under`: it comes from under the shop's bar and pushes down
 * what lies below it (`under` is the column it heads). `slot`: it comes out of the page itself, cut at the slot's edge,
 * once the buyer looks there. Returns how long it takes.
 */
export function feed(paper: HTMLElement | null, { under, slot }: { under?: HTMLElement | null; slot?: HTMLElement | null }) {
  if (!paper || calm() || !paper.animate) return 0
  const length = paper.offsetHeight + (under ? 16 : 24)
  const LINES = 7
  const pulls: Keyframe[] = []
  for (let i = 0; i < LINES; i++) {
    const y = `translateY(${px(-length * (1 - (i / LINES) ** 1.2))})`
    pulls.push({ transform: y, offset: i / LINES, easing: 'linear' }, { transform: y, offset: (i + 0.26) / LINES, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' })
  }
  pulls.push({ transform: 'none' })
  const out = (under ?? paper).animate(pulls, { duration: FEED })
  // Torn off to one side: that corner goes first.
  const tear = paper.animate(
    [{ transform: 'none', easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' }, { transform: 'translateY(8px) rotate(1.2deg)', offset: 0.36, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' }, { transform: 'translateY(-1.5px) rotate(-0.3deg)', offset: 0.74, easing: 'ease-in-out' }, { transform: 'none' }],
    { duration: PAPER - TEAR, delay: TEAR },
  )
  if (!slot) return PAPER
  out.pause()
  tear.pause()
  slot.classList.add('slot')
  const eye = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return
      eye.disconnect()
      out.play()
      tear.play()
      setTimeout(() => slot.classList.add('slot-shut'), TEAR + 60)
      setTimeout(() => slot.classList.remove('slot', 'slot-shut'), PAPER)
    },
    { rootMargin: '0px 0px -12% 0px' },
  )
  eye.observe(slot)
  return PAPER
}

const SEEN = 'shopi_orders'

/**
 * How far an order has come since this phone last looked at it: `then(before)` runs once, when it is further than it was
 * (the page was opened again, or changed while it was open), never again for the same step. For the order placed a moment
 * ago everything is new. What was seen is kept on the phone: [[code, step], …], the newest 20.
 */
export function useProgress(code: string, step: number, fresh: boolean, then: (before: number) => void) {
  const run = useRef(then)
  run.current = then
  useEffect(() => {
    let list: [string, number][] = []
    try {
      list = JSON.parse(localStorage.getItem(SEEN) ?? '[]')
      localStorage.setItem(SEEN, JSON.stringify([...list.filter(([c]) => c !== code), [code, step]].slice(-20)))
    } catch {
      return
    }
    const before = list.find(([c]) => c === code)?.[1]
    if (before != null ? step > before : fresh) run.current(before ?? 0)
  }, [code, step, fresh])
}

/** The steps the order has reached are struck one after the other, then the one it is at now fills up. */
export function strike(card: HTMLElement | null, before: number, step: number, delay = 0) {
  const bars = card?.querySelectorAll<HTMLElement>('[data-bar]')
  if (!card || !bars) return 0
  const HIT = 150
  for (let i = before; i < step; i++) {
    const at = delay + (i - before) * HIT
    play(bars[i], [{ transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }, { transform: 'translateY(-5px) scale(1.03, 1.9)', offset: 0.32, easing: 'cubic-bezier(0.7, 0, 1, 0.6)' }, { transform: 'scale(1.03, 0.55)', offset: 0.5, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' }, { transform: 'scale(1, 1.25)', offset: 0.72, easing: 'ease-in-out' }, { transform: 'none' }], {
      duration: 380,
      delay: at,
      easing: 'linear',
    })
    play(card, [{ transform: 'none' }, { transform: 'translateY(1.5px)', offset: 0.35 }, { transform: 'none' }], { duration: 170, delay: at + 190, easing: 'ease-out' })
  }
  const end = delay + (step - before) * HIT
  if (bars[step]) play(bars[step], [{ clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0 0 0 round 99px)' }], { duration: 420, delay: end + 80, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'backwards' })
  return end
}

/* ---------- The discount's coupon ---------- */

const SCISSORS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><g data-blade><circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M14.8 14.8 20 20"/></g><g data-blade><circle cx="6" cy="18" r="3"/><path d="M20 4 8.12 15.88"/></g></svg>'

/** The coupon is cut out along its lower edge, comes free, and what it takes off falls into the sum. */
export function cutCoupon(coupon: HTMLElement | null, amount: HTMLElement | null) {
  if (!coupon?.getClientRects().length || calm() || document.hidden) return
  const w = coupon.offsetWidth
  const line = document.createElement('span')
  line.className = 'cut-line'
  line.setAttribute('aria-hidden', 'true')
  const tool = document.createElement('span')
  tool.className = 'cut-tool'
  tool.setAttribute('aria-hidden', 'true')
  tool.innerHTML = SCISSORS
  coupon.appendChild(line)
  coupon.appendChild(tool)
  const o = { duration: 380, easing: 'cubic-bezier(0.4, 0.1, 0.5, 1)', fill: 'both' as const }
  play(line, [{ clipPath: 'inset(-2px 0 -2px 0)' }, { clipPath: 'inset(-2px 0 -2px 100%)' }], o)
  play(tool, [{ transform: 'translateX(-14px)' }, { transform: `translateX(${px(w - 2)})` }], o)
  play(tool, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { ...o, easing: 'linear' })
  tool.querySelectorAll('[data-blade]').forEach((blade, i) =>
    play(blade, [{ transform: 'none' }, { transform: `rotate(${i ? 17 : -17}deg)` }], { duration: 64, iterations: 6, direction: 'alternate', easing: 'ease-in-out' }),
  )
  play(coupon, [{ transform: 'none', easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' }, { transform: 'translateY(4px) rotate(-1.3deg)', offset: 0.36, easing: 'ease-in-out' }, { transform: 'translateY(-1px) rotate(0.5deg)', offset: 0.7, easing: 'ease-in-out' }, { transform: 'none' }], {
    duration: 420,
    delay: 340,
    easing: 'linear',
  })
  carry(coupon.querySelector('p'), amount, 300, 420)
  setTimeout(() => {
    line.remove()
    tool.remove()
  }, 400)
}
/** When what the coupon takes off has reached the sum. */
export const COUPON_LANDS = 700

/** The same figure as before until `ms` later: the total turns when the discount has landed in it. */
export function useAfter<T>(value: T, ms: number) {
  const [now, setNow] = useState(value)
  useEffect(() => {
    if (Object.is(now, value)) return
    const id = setTimeout(() => setNow(value), calm() ? 0 : ms)
    return () => clearTimeout(id)
  }, [value, now, ms])
  return ms ? now : value
}

/** Taken off the page, it drops out of its place. */
export function fallAway(el: HTMLElement | null) {
  if (!el?.getClientRects().length || calm()) return
  const r = el.getBoundingClientRect()
  const gone = el.cloneNode(true) as HTMLElement
  gone.inert = true
  gone.setAttribute('aria-hidden', 'true')
  gone.style.cssText = `position:fixed;left:${px(r.left)};top:${px(r.top)};width:${px(r.width)};z-index:29;pointer-events:none;transform-origin:12% 0`
  el.closest('main')!.appendChild(gone)
  play(gone, [{ transform: 'none', opacity: 1, easing: 'ease-in' }, { transform: 'translateY(16px) rotate(4deg)', opacity: 1, offset: 0.4, easing: 'ease-in' }, { transform: 'translateY(110px) rotate(9deg)', opacity: 0 }], { duration: 340, easing: 'linear', fill: 'both' })
  setTimeout(() => gone.remove(), 340)
}
