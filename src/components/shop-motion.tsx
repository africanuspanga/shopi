import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { SPRING, calm, frames, play, roll } from '#/lib/motion'

/**
 * Movement on the pages buyers use (DESIGN.md, "Motion"): the bag that takes a photo, products that find their new places,
 * tags on strings, the stamp. Checkout's and the order's paper is in order-motion.tsx, so a shop's page never loads it.
 * Everything here is played on elements that already stand where they belong, so without it (an old browser, "reduce
 * motion") the page is simply right.
 */

export const px = (n: number) => `${n.toFixed(2)}px`
export const smooth = (u: number) => u * u * (3 - 2 * u)

/* ---------- Into the bag ---------- */

/** When the photo on its way reaches the bag, on performance.now()'s clock: the count waits for it. */
let landing = 0
let clearFlight = () => {}

/** Milliseconds: the bag is down and open, the photo is in, everything is back. */
const OPEN = 170
const IN = 600
const DONE = 1240
/** How far the bag comes down to take it, and how much further the weight pulls it. */
const DIP = 15
const SAG = 9

/**
 * The photo is picked up, thrown in an arc and dropped into the bag at the top of the page. The bag comes down and puts up
 * its handle to take it, sags under the weight, and the handle, still held from above, is pulled long before it follows.
 * From the button when the photo itself is off the screen. The bag's count changes when the photo is in (BagCount).
 */
export function dropInBag(photo: HTMLElement | null, button: HTMLElement | null) {
  clearFlight()
  landing = 0
  const bag = [...document.querySelectorAll<HTMLElement>('[data-bag]')].find((b) => b.getClientRects().length)
  const src = photo?.querySelector('img')
  const slide = photo && src && [...photo.querySelectorAll('img')][Math.round(photo.scrollLeft / (photo.clientWidth || 1))]
  if (!bag || !photo || !slide || calm() || !bag.animate || document.hidden) return
  const b = bag.getBoundingClientRect()
  const p = photo.getBoundingClientRect()
  const top = Math.max(p.top, 64)
  const shown = Math.min(p.bottom, innerHeight) - top
  const whole = shown > p.height * 0.45
  const from = !whole && button ? button.getBoundingClientRect() : null
  const w0 = whole ? (shown > p.height * 0.9 ? p.width : Math.min(p.width, shown * 0.8)) : 26
  const x0 = from ? from.left + from.width / 2 : p.left + p.width / 2
  const y0 = from ? from.top + 14 : shown > p.height * 0.9 ? p.top + p.height / 2 : top + shown / 2
  const w1 = 26
  const rim = b.top + DIP
  const x1 = b.left + b.width / 2
  const y1 = rim + w1 * 0.625 + 2
  const peak = Math.min(rim - w1 * 0.625 - 5, y0 - 40)
  const turn = Math.sqrt(y0 - peak) / (Math.sqrt(y0 - peak) + Math.sqrt(y1 - peak))
  const tilt = x1 > x0 ? 9 : -9

  const card = document.createElement('div')
  card.className = 'fly'
  card.setAttribute('aria-hidden', 'true')
  const print = card.appendChild(document.createElement('div'))
  const img = print.appendChild(document.createElement('img'))
  img.src = slide.currentSrc || slide.src
  img.alt = ''
  document.body.appendChild(card)

  const N = 30
  const path: Keyframe[] = []
  const cut: Keyframe[] = []
  for (let i = 0; i <= N; i++) {
    const at = i / N
    // It is lifted before it flies: slow off the page, then as fast as anything thrown.
    const u = at < 0.22 ? (at / 0.22) ** 2 * 0.13 : 0.13 + ((at - 0.22) / 0.78) * 0.87
    const y = u < turn ? peak + (y0 - peak) * (1 - u / turn) ** 2 : peak + (y1 - peak) * ((u - turn) / (1 - turn)) ** 2
    // Over the bag a little before it is down, so that it drops in.
    const x = x0 + (x1 - x0) * (u > 0.9 ? 1 : 1 - (1 - u / 0.9) ** 1.35)
    const w = from ? (u < 0.3 ? w0 + (74 - w0) * smooth(u / 0.3) : w1 + (74 - w1) * (1 - (u - 0.3) / 0.7) ** 1.5) : w1 + (w0 - w1) * (1 - u) ** 2.7
    const h = w * 1.25
    path.push({ transform: `translate(${px(x - 60)}, ${px(y - 75)}) rotate(${(tilt * Math.sin(Math.PI * u)).toFixed(2)}deg) scale(${(w / 120).toFixed(4)})` })
    // Below the bag's rim it is inside the bag.
    cut.push({ clipPath: `inset(-40px -40px ${u > turn && y + h / 2 > rim ? (Math.min(1, (y + h / 2 - rim) / h) * 150).toFixed(1) : -40}px -40px)` })
  }
  const run = { duration: IN, easing: 'linear', fill: 'both' as const }
  card.animate(path, run)
  print.animate(cut, run)
  print.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, pseudoElement: '::before', fill: 'both' })
  img.animate([{ borderRadius: from ? '13px' : getComputedStyle(photo).borderRadius }, { borderRadius: '13px' }], { duration: 160, fill: 'both' })

  const at = (ms: number) => ms / DONE
  const out = 'cubic-bezier(0.2, 0.7, 0.3, 1)'
  const sway = 'cubic-bezier(0.4, 0, 0.5, 1)'
  const pose = (y: number, turned = 0) => `translateY(${y}px) rotate(${turned}deg)`
  bag.animate(
    [
      { transform: pose(0), easing: out },
      { transform: pose(DIP), offset: at(OPEN) },
      { transform: pose(DIP), offset: at(IN - 30), easing: 'cubic-bezier(0.2, 0.5, 0.4, 1)' },
      { transform: pose(DIP + SAG, 3), offset: at(IN + 60), easing: sway },
      { transform: pose(DIP - 4, -2.2), offset: at(IN + 200), easing: sway },
      { transform: pose(DIP + 1.5, 1.3), offset: at(IN + 330), easing: sway },
      { transform: pose(-1.5, -0.6), offset: at(DONE - 130), easing: sway },
      { transform: pose(0) },
    ],
    { duration: DONE },
  )
  // The handle is held from above: as the bag drops it is pulled long, as the bag rises it folds.
  const arch = (up: number, long = 1) => `translateY(${(1 - up) * 100}%) scaleY(${long})`
  bag.querySelector('[data-handle]')?.animate(
    [
      { transform: arch(0), opacity: 1, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1.25)' },
      { transform: arch(1), opacity: 1, offset: at(OPEN + 40) },
      { transform: arch(1), opacity: 1, offset: at(IN - 30), easing: 'cubic-bezier(0.2, 0.5, 0.4, 1)' },
      { transform: arch(1, 1 + SAG / 13), opacity: 1, offset: at(IN + 60), easing: sway },
      { transform: arch(1, 0.78), opacity: 1, offset: at(IN + 200), easing: sway },
      { transform: arch(1, 1.1), opacity: 1, offset: at(IN + 330), easing: sway },
      { transform: arch(0), opacity: 1, offset: at(DONE - 130) },
      { transform: arch(0), opacity: 1 },
    ],
    { duration: DONE },
  )
  landing = performance.now() + IN - 20
  const id = setTimeout(() => card.remove(), IN + 20)
  clearFlight = () => {
    clearTimeout(id)
    card.remove()
    clearFlight = () => {}
  }
}

/** A page that goes away takes a photo still in the air with it. */
export const useFlight = () => useEffect(() => () => clearFlight(), [])

/** The bag's handle, out of sight behind the pill until something is dropped in (dropInBag). The arch of Shopi's own bag. */
export function BagHandle() {
  return (
    <span aria-hidden className="bag-handle">
      <svg data-handle viewBox="0 0 28 14" fill="none" stroke="currentColor">
        <path d="M4 16V12a10 10 0 0 1 20 0v4" />
      </svg>
    </span>
  )
}

/** How many things are in the bag. It turns to the new number, and to the shop's colour, when the photo has dropped in. */
export function BagCount({ n }: { n: number }) {
  const [now, setNow] = useState(n)
  const text = useRef<HTMLSpanElement>(null)
  const born = useRef(0)
  useEffect(() => {
    born.current = performance.now()
  }, [])
  useEffect(() => {
    if (n === now) return
    // What the bag held when the page opened is simply there (it is read from the phone just after the first paint).
    const adding = performance.now() - born.current > 600
    const id = setTimeout(
      () => {
        setNow(n)
        if (adding) requestAnimationFrame(() => roll(text.current, String(now)))
      },
      adding ? Math.max(0, landing - performance.now()) : 0,
    )
    return () => clearTimeout(id)
  }, [n, now])
  return (
    <span className={`tnum flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-13 transition-colors ${now ? 'bg-moto text-on-moto' : 'bg-ink text-white'}`}>
      <span ref={text}>{now}</span>
    </span>
  )
}

/* ---------- Choosing ---------- */

/**
 * The ink slides from the chip it was on to the one tapped, over anything between them, and the words turn white as it
 * passes; the first choice spreads from the middle of its chip. A copy of the chips in white on ink lies over them and
 * shows only through a window the size of a chip (as Chips does it).
 */
export function slideInk(root: HTMLElement | null, from: Element | null | undefined, to: Element | null | undefined, round = 999) {
  if (!root || !to || from === to || calm()) return
  root.querySelector(':scope > .ink-over')?.remove()
  const at = root.getBoundingClientRect()
  const w = root.scrollWidth
  const h = root.scrollHeight
  const hole = (el: Element, small = 0) => {
    const r = el.getBoundingClientRect()
    const x = r.left - at.left + root.scrollLeft + (r.width / 2) * small
    const y = r.top - at.top + (r.height / 2) * small
    return `inset(${px(y)} ${px(w - x - r.width * (1 - small))} ${px(h - y - r.height * (1 - small))} ${px(x)} round ${round}px)`
  }
  const over = root.cloneNode(true) as HTMLElement
  over.inert = true
  over.setAttribute('aria-hidden', 'true')
  over.classList.add('ink-over')
  over.style.width = px(w)
  over.style.height = px(h)
  const steps = [{ clipPath: from ? hole(from) : hole(to, 0.75) }, { clipPath: hole(to) }]
  root.dataset.sliding = ''
  // First among them: last, it would push what follows down by a gap (space-y counts the last child).
  root.insertBefore(over, root.firstChild)
  const ms = from ? 320 : 200
  play(over, steps, { duration: ms, easing: 'cubic-bezier(0.4, 0.25, 0.2, 1)', fill: 'both' })
  // The chip itself turns ink in the same breath as the copy goes, however late a slow phone gets here.
  setTimeout(() => {
    if (!over.isConnected) return
    root.dataset.sliding = 'end'
    over.remove()
    setTimeout(() => root.dataset.sliding === 'end' && delete root.dataset.sliding, 60)
  }, ms)
}

/** The ink on whichever button of `root` is pressed follows the choice. */
export function useInk(root: RefObject<HTMLElement | null>, value: unknown, round?: number) {
  const was = useRef<Element | null>(null)
  useLayoutEffect(() => {
    // A sold-out option is only outlined when it is chosen: no ink goes there.
    const now = root.current?.querySelector('[aria-pressed="true"]:not([data-soldout="true"])') ?? null
    if (now && was.current !== now && root.current?.dataset.ink != null)
      slideInk(root.current, was.current?.isConnected ? was.current : null, now, round)
    was.current = now
    if (root.current) root.current.dataset.ink = ''
  }, [root, value, round])
}

/** A short, quick no. */
export function shake(el: Element | null | undefined) {
  play(el, { transform: ['none', 'translateX(-4px)', 'translateX(3.5px)', 'translateX(-2.5px)', 'translateX(1.5px)', 'none'] }, { duration: 260, easing: 'ease-in-out' })
}

/* ---------- Products finding their places ---------- */

type Spot = { x: number; y: number; w: number; el: HTMLElement }

/**
 * When a grid of products changes (a filter, a word typed in the search), the ones that stay slide to their new places,
 * the ones that leave are taken away and the new ones are put down. `order` is the products' ids: a change of it is the
 * moment. Children carry their id in data-id. Only what is on the screen moves.
 */
export function useShuffle(grid: RefObject<HTMLElement | null>, order: string) {
  const last = useRef(order)
  const before = useRef<Map<string, Spot> | null>(null)
  // Where everything stands now, read as the new list is drawn and before the page has it.
  if (last.current !== order && grid.current && !before.current) before.current = spots(grid.current)
  useLayoutEffect(() => {
    const was = before.current
    before.current = null
    last.current = order
    const el = grid.current
    if (!was || !el || calm() || document.hidden) return
    const now = spots(el)
    const top = el.getBoundingClientRect().top
    const near = (y: number) => y + top > -420 && y + top < innerHeight + 60
    for (const [id, a] of was) {
      if (now.has(id) || !near(a.y)) continue
      const gone = a.el.cloneNode(true) as HTMLElement
      gone.inert = true
      gone.style.cssText = `position:absolute;left:${a.x}px;top:${a.y}px;width:${a.w}px;pointer-events:none`
      el.appendChild(gone)
      play(gone, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.9)' }], { duration: 150, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'both' })
      setTimeout(() => gone.remove(), 150)
    }
    let fresh = 0
    for (const [id, b] of now) {
      const a = was.get(id)
      if (!a) {
        if (near(b.y)) play(b.el, [{ opacity: 0, transform: 'translateY(14px) scale(0.94)' }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: 'none' }], { ...SPRING.snap, duration: 380, delay: 20 + Math.min(fresh++, 5) * 30 })
        continue
      }
      let dx = a.x - b.x
      let dy = a.y - b.y
      if ((Math.abs(dx) < 1 && Math.abs(dy) < 1) || !(near(a.y) || near(b.y))) continue
      // From far off the screen it comes from just outside it.
      const far = Math.hypot(dx, dy)
      if (far > 620) {
        dx *= 620 / far
        dy *= 620 / far
      }
      play(b.el, [{ transform: `translate(${px(dx)}, ${px(dy)})` }, { transform: `translate(${px(-dx * 0.012)}, ${px(-dy * 0.012)})`, offset: 0.7, easing: 'ease-in-out' }, { transform: 'none' }], {
        duration: 430,
        easing: 'cubic-bezier(0.3, 0.75, 0.2, 1)',
      })
    }
  }, [grid, order])
}

function spots(grid: HTMLElement) {
  const g = grid.getBoundingClientRect()
  const map = new Map<string, Spot>()
  for (const el of grid.children as Iterable<HTMLElement> & HTMLCollection)
    if ((el as HTMLElement).dataset.id && !(el as HTMLElement).inert) {
      const r = el.getBoundingClientRect()
      map.set((el as HTMLElement).dataset.id!, { x: r.left - g.left, y: r.top - g.top, w: r.width, el: el as HTMLElement })
    }
  return map
}

/* ---------- Tags on strings ---------- */

let watcher: IntersectionObserver | null = null

/** Swings the tag once, when it is on the screen and its photo has arrived. */
function hang(el: HTMLElement | null) {
  if (!el || calm() || typeof IntersectionObserver === 'undefined') return
  watcher ??= new IntersectionObserver(
    (all) => {
      for (const e of all) {
        if (!e.isIntersecting) continue
        const tag = e.target as HTMLElement
        watcher!.unobserve(tag)
        const swing = () => play(tag, { transform: ['none', 'rotate(13deg)', 'rotate(-9deg)', 'rotate(6deg)', 'rotate(-3.5deg)', 'rotate(1.5deg)', 'none'] }, { duration: 1500, easing: 'ease-in-out', delay: 60 })
        const photo = tag.parentElement?.querySelector('img')
        if (photo && !photo.complete) photo.addEventListener('load', swing, { once: true })
        else swing()
      }
    },
    { rootMargin: '-70px 0px -12% 0px', threshold: 1 },
  )
  watcher.observe(el)
  return () => watcher?.unobserve(el)
}

/** A tag tied to the top edge of a product's photo. */
export function HangingTag({ children }: { children: ReactNode }) {
  return (
    <div ref={hang} data-hang className="tag-hang absolute top-0 left-2.5 flex pt-2.5">
      <svg aria-hidden viewBox="0 0 40 11" preserveAspectRatio="none" className="tag-string">
        <path d="M6 11 20 0l14 11" vectorEffect="non-scaling-stroke" />
      </svg>
      {children}
    </div>
  )
}

/** A row that is swiped: its tags hang back as it sets off, swing on when it stops. */
export function useSwing(row: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = row.current
    if (!el || calm()) return
    let x = el.scrollLeft
    let seen = x
    let v = 0
    let a = 0
    let w = 0
    let quiet = 0
    let tags: HTMLElement[] = []
    let stop: (() => void) | null = null
    const step = (dt: number) => {
      if (!dt) return true
      const speed = Math.max(-2400, Math.min(2400, (seen - x) / dt))
      x = seen
      // What moves the tag is the row setting off and stopping, felt over 24 ms on any screen's rate.
      const change = (speed - v) * (1 - Math.exp(-dt / 0.024))
      v += change
      w += (-150 * a - 5.2 * w) * dt + change * 0.1
      a = Math.max(-24, Math.min(24, a + w * dt))
      quiet = Math.abs(a) < 0.15 && Math.abs(w) < 2 && Math.abs(speed) < 2 ? quiet + dt : 0
      for (const t of tags) t.style.rotate = quiet > 0.1 ? '' : `${a.toFixed(2)}deg`
      if (quiet <= 0.1) return true
      stop = null
      a = w = v = 0
      return false
    }
    const onScroll = () => {
      seen = el.scrollLeft
      if (stop) return
      quiet = 0
      tags = [...el.querySelectorAll<HTMLElement>('[data-hang]')]
      if (tags.length) stop = frames(step)
      else x = seen
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      stop?.()
    }
  }, [row])
}

/* ---------- The stamp ---------- */

/**
 * "Paid", stamped on the order in the shop's colour. It is there whenever the order is paid; `hit` milliseconds from now
 * the stamp comes down for it (null: it was stamped before). Seen from above, so it stays over its own place: lifted, it
 * is only larger.
 */
export function Stamp({ children, hit }: { children: ReactNode; hit: number | null }) {
  const mark = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = mark.current
    if (!el || hit == null || calm()) return
    const tool = document.createElement('span')
    tool.className = 'stamper'
    el.parentElement!.appendChild(tool)
    const o = { duration: 760, delay: hit, easing: 'linear', fill: 'both' as const }
    const pose = (x: number, y: number, k: number, turned: number) => `translate(${x}px, ${y}px) rotate(${turned - 8}deg) scale(${k})`
    play(
      tool,
      [
        { transform: pose(4, -7, 1.7, 7), opacity: 0, easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
        { transform: pose(3, -5, 1.56, 3), opacity: 1, offset: 0.26, easing: 'cubic-bezier(0.8, 0, 1, 0.7)' },
        { transform: pose(0, 0, 1, 0), opacity: 1, offset: 0.4, easing: 'linear' },
        { transform: pose(0, 0.5, 0.985, 0), opacity: 1, offset: 0.55, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
        { transform: pose(2, -4, 1.4, 2), opacity: 1, offset: 0.78, easing: 'ease-in' },
        { transform: pose(4, -7, 1.62, 5), opacity: 0 },
      ],
      o,
    )
    play(el, [{ opacity: 0 }, { opacity: 0, offset: 0.41 }, { opacity: 1, offset: 0.42 }, { opacity: 1 }], o)
    const land = hit + 760 * 0.4
    play(el.closest('section'), [{ transform: 'none' }, { transform: 'translateY(5px) rotate(0.45deg)', offset: 0.22, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' }, { transform: 'translateY(-1.5px) rotate(-0.12deg)', offset: 0.6, easing: 'ease-in-out' }, { transform: 'none' }], {
      duration: 420,
      delay: land,
      easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)',
    })
    const id = setTimeout(() => tool.remove(), hit + 770)
    return () => {
      clearTimeout(id)
      tool.remove()
    }
  }, [hit])
  return (
    <span aria-hidden className="absolute top-4 right-5 md:top-5 md:right-6">
      <span ref={mark} className="stamp-mark text-15 font-semibold">
        {children}
      </span>
    </span>
  )
}

/* ---------- What was chosen is carried to where it counts ---------- */

/**
 * The words of `to` are picked up at `from` on an ink label and laid down where they belong; `to` shows them when they
 * land. Off the screen they simply leave towards it.
 */
export function carry(from: Element | null | undefined, to: HTMLElement | null | undefined, delay = 0, ms = 440) {
  if (!from || !to || calm() || document.hidden) return
  const a = from.getBoundingClientRect()
  const b = to.getBoundingClientRect()
  if (!b.width) return
  const look = getComputedStyle(to)
  const tag = document.createElement('span')
  tag.className = 'carry'
  tag.setAttribute('aria-hidden', 'true')
  tag.textContent = to.textContent
  tag.style.font = look.font
  tag.style.letterSpacing = look.letterSpacing
  tag.style.left = px(b.left + b.width / 2)
  tag.style.top = px(b.top + b.height / 2)
  document.body.appendChild(tag)
  const dx = a.left + a.width / 2 - b.left - b.width / 2
  const dy = a.top + a.height / 2 - b.top - b.height / 2
  const path = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12
    // Lifted a little, then it falls: down faster than across.
    const x = dx * (1 - smooth(u))
    const y = dy * (1 - u * u * (2.1 - 1.1 * u)) - Math.sin(Math.PI * Math.min(1, u * 1.6)) * 10
    return { transform: `translate(-50%, -50%) translate(${px(x)}, ${px(y)}) scale(${(1 + 0.12 * Math.sin(Math.PI * u)).toFixed(3)})` }
  })
  play(tag, path, { duration: ms, delay, easing: 'linear', fill: 'both' })
  play(tag, [{ opacity: 0 }, { opacity: 1 }], { duration: 60, delay, fill: 'both' })
  play(to, [{ opacity: 0 }, { opacity: 0 }], { duration: delay + ms, easing: 'linear' })
  setTimeout(() => {
    tag.classList.add('carry-down')
    setTimeout(() => tag.remove(), 200)
  }, delay + ms)
}

/** A bell, rung once: its clapper comes after it. */
export function ring(bell: SVGElement | null) {
  const swing = (...deg: number[]) => ({ transform: ['none', ...deg.map((d) => `rotate(${d}deg)`), 'none'] })
  play(bell, swing(16, -14, 11, -8, 5, -2), { duration: 900, delay: 120, easing: 'ease-in-out' })
  const clapper = bell?.querySelector('path')
  if (clapper) play(clapper, { transform: ['none', 'translateX(-2.5px)', 'translateX(3px)', 'translateX(-2.5px)', 'translateX(1.5px)', 'translateX(-1px)', 'none', 'none'] }, { duration: 900, delay: 170, easing: 'ease-in-out' })
}
