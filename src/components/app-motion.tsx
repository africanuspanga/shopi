import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { SPRING, calm, play, useChange, useKept } from '#/lib/motion'

/**
 * Movements of the seller's own screens (DESIGN.md, "Motion"): each one answers something the seller did or something
 * that happened to the shop, and never plays on the first page the server drew.
 */

/* ---------- Bars ---------- */

/** Bars stand up from their line one after the other, or go from the heights they had (`from`, in shares of today's), `wait` ms from now. */
export function growBars(bars: Iterable<Element> | undefined, from?: number[], wait = 0) {
  let i = 0
  let turn = 0
  for (const bar of bars ?? []) {
    const was = from ? from[i] : 0
    i++
    if (was == null || !Number.isFinite(was) || Math.abs(was - 1) < 0.01) continue
    play(
      bar,
      [
        { transform: `scaleY(${was})`, easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' },
        { transform: `scaleY(${1 + (1 - was) * 0.06})`, offset: 0.66, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' },
        { transform: 'none' },
      ],
      { duration: 480, delay: wait + turn++ * 45, easing: 'linear' },
    )
  }
}

/* ---------- The QR code puts itself together ---------- */

/**
 * The code's squares fly in from around it and click into their places, a few at a time; the three corner eyes are
 * stamped on first. It is a copy laid over the real code, taken away when it is whole. Once per page load.
 */
let assembled = false
export function assembleQr(tile: HTMLElement | null, delay = 0) {
  const svg = tile?.querySelector('svg')
  const sheet = svg?.querySelector(':scope > g')
  if (!tile || !svg || !sheet || assembled || calm() || document.hidden || !tile.getBoundingClientRect().width) return
  assembled = true
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.removeAttribute('role')
  copy.removeAttribute('aria-label')
  copy.setAttribute('aria-hidden', 'true')
  const g = copy.querySelector(':scope > g')!
  const eyes = Array.from(g.children).filter((c) => c.tagName === 'g')
  const dots = Array.from(g.children).filter((c) => c.tagName === 'rect')
  const GROUPS = 14
  const packs = Array.from({ length: GROUPS }, () => document.createElementNS('http://www.w3.org/2000/svg', 'g'))
  // The same scatter every time: neighbours end up in different packs.
  dots.forEach((d, i) => packs[(i * 7 + ((i / 9) | 0) * 5) % GROUPS].appendChild(d))
  for (const p of packs) g.insertBefore(p, eyes[0] ?? null)
  copy.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:visible'
  const holder = document.createElement('span')
  holder.className = 'qr-build'
  holder.appendChild(copy)
  svg.parentElement!.appendChild(holder)
  svg.style.visibility = 'hidden'
  const anims = [
    ...eyes.map((e, i) =>
      play(e, [{ transform: 'scale(2.1)', opacity: 0, easing: 'cubic-bezier(0.6, 0, 1, 0.7)' }, { transform: 'scale(0.9)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 230, delay: delay + i * 70, easing: 'ease-out', fill: 'both' }),
    ),
    ...packs.map((p, i) => {
      const a = (i * 2.4) % (Math.PI * 2)
      const far = 9 + (i % 4) * 3
      return play(
        p,
        [
          { transform: `translate(${(Math.cos(a) * far).toFixed(1)}px, ${(Math.sin(a) * far).toFixed(1)}px)`, opacity: 0, easing: 'cubic-bezier(0.3, 0.6, 0.2, 1)' },
          { opacity: 1, offset: 0.35 },
          { transform: `translate(${(-Math.cos(a) * 0.5).toFixed(2)}px, ${(-Math.sin(a) * 0.5).toFixed(2)}px)`, opacity: 1, offset: 0.78, easing: 'ease-in-out' },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 420, delay: delay + 190 + i * 38, easing: 'linear', fill: 'both' },
      )
    }),
  ]
  const done = () => {
    holder.remove()
    svg.style.visibility = ''
  }
  const last = anims.at(-1)
  if (last) last.onfinish = done
  setTimeout(done, delay + 190 + GROUPS * 38 + 600)
}

/* ---------- Things put in their places ---------- */

/** Something let go of above its place: it falls, gives as it lands and settles. */
function drop(el: Element | undefined, height: number, turn: number, delay: number) {
  play(
    el,
    [
      { transform: `translateY(${-height}px) rotate(${turn}deg) scale(1.12)`, opacity: 0, easing: 'cubic-bezier(0.5, 0, 0.95, 0.65)' },
      { opacity: 1, offset: 0.2 },
      { transform: 'translateY(2px) scale(1.035, 0.965)', offset: 0.5, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
      { transform: `translateY(${(-height * 0.05).toFixed(1)}px) rotate(${(turn * -0.12).toFixed(2)}deg) scale(0.99, 1.012)`, offset: 0.74, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    { duration: 520, delay, easing: 'linear' },
  )
}

/**
 * The seller's row of Top picks, like cards on a counter: the one they move is lifted over the other, which ducks
 * under it; a new one is dropped on its slot. `lead` is the pick they moved.
 */
export function useDeal(row: RefObject<HTMLElement | null>, ids: string[], lead: RefObject<string | null>) {
  useChange(ids.join(), (a, b) => {
    const now = a.split(',')
    const was = b.split(',')
    const slots = Array.from((row.current?.children ?? []) as Iterable<HTMLElement>)
    const at = slots.map((s) => s.offsetLeft)
    now.forEach((id, i) => {
      const el = slots[i]
      const j = was.indexOf(id)
      if (!el || j === i) return
      if (j < 0) return drop(el, 52, -7, 190)
      const dx = (at[j] ?? at[i]) - at[i]
      const over = id === lead.current
      el.style.zIndex = over ? '2' : '1'
      const a = play(
        el,
        [
          { transform: `translateX(${dx}px)`, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
          { transform: `translate(${dx * 0.5}px, ${over ? -12 : 4}px) rotate(${over ? Math.sign(-dx) * 5 : 0}deg) scale(${over ? 1.12 : 0.9})`, offset: 0.46, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' },
          { transform: over ? 'scale(1.04, 0.95)' : `translateX(${dx * -0.03}px)`, offset: 0.82, easing: 'ease-out' },
          { transform: 'none' },
        ],
        { duration: 460, delay: 150, easing: 'linear' },
      )
      const down = () => (el.style.zIndex = '')
      if (a) a.onfinish = down
      else down()
    })
    lead.current = null
  })
}

/**
 * The seller comes back to their products after saving a new one: it is dropped into its place and the others make
 * room; after deleting one they close the gap. `key` names the list between screens.
 */
export function useArrivals(grid: RefObject<HTMLElement | null>, key: string, ids: string[]) {
  const arrived = useRef(false)
  useKept(key, ids.join(), (a, b) => {
    // Only on the way in: while the page is open its own changes are `useShuffle`'s.
    if (arrived.current || calm() || !grid.current) return
    const now = a.split(',')
    const was = b.split(',')
    const cells = Array.from(grid.current.children as Iterable<HTMLElement> & HTMLCollection).filter((c) => (c as HTMLElement).dataset.id) as HTMLElement[]
    const spots = cells.map((c) => ({ x: c.offsetLeft, y: c.offsetTop }))
    let fresh = 0
    cells.forEach((el, i) => {
      if (spots[i].y > spots[0].y + innerHeight) return
      const j = was.indexOf(el.dataset.id!)
      if (j < 0) {
        if (fresh < 4 && now.length - was.length < 5) drop(el, 96, fresh % 2 ? 5 : -5, 170 + fresh++ * 90)
        return
      }
      const from = spots[j]
      if (!from || j === i) return
      play(el, [{ transform: `translate(${from.x - spots[i].x}px, ${from.y - spots[i].y}px)` }, { transform: 'none' }], { ...SPRING.snap, duration: 380, delay: 40 + Math.min(i, 6) * 18 })
    })
  })
  useLayoutEffect(() => {
    arrived.current = true
  }, [])
}

/**
 * A list's rows are slips of paper: those that stay slide to their new places over the ones that go, and a new one comes
 * out from under the slip above it. `order` is the ids shown; each row carries its own as `data-id`, and the list is
 * `relative` inside a card that hides what hangs over.
 */
export function useRows(list: RefObject<HTMLElement | null>, order: string) {
  const last = useRef(order)
  const before = useRef<Map<string, { y: number; el: HTMLElement }> | null>(null)
  const read = (el: HTMLElement) => new Map((Array.from(el.children as Iterable<HTMLElement> & HTMLCollection) as HTMLElement[]).filter((r) => r.dataset.id).map((r) => [r.dataset.id!, { y: r.offsetTop, el: r }]))
  // Where the rows lie now, read as the new list is drawn and before the page has it.
  if (last.current !== order && list.current && !before.current) before.current = read(list.current)
  useLayoutEffect(() => {
    const was = before.current
    before.current = null
    last.current = order
    const el = list.current
    if (!was || !el || calm() || document.hidden) return
    const top = el.getBoundingClientRect().top
    const seen = (y: number) => y + top > -200 && y + top < innerHeight + 100
    const now = read(el)
    for (const [id, a] of was) {
      if (now.has(id) || !seen(a.y)) continue
      const gone = a.el.cloneNode(true) as HTMLElement
      gone.removeAttribute('data-id')
      gone.inert = true
      gone.classList.add('row-gone')
      gone.style.top = `${a.y}px`
      // First, not last: `divide-y` lines every row but the last, so a ghost there would give the real last row an edge.
      el.insertBefore(gone, el.firstChild)
      play(gone, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 60, easing: 'linear', fill: 'both' })
      setTimeout(() => gone.remove(), 230)
    }
    let lead = -64
    let turn = 0
    for (const [id, b] of now) {
      const a = was.get(id)
      const from = a ? a.y : lead
      // A new row sets out from where the slip above it was.
      if (a) lead = a.y
      if (Math.abs(from - b.y) < 1 || !(seen(from) || seen(b.y))) continue
      const dy = Math.max(-520, Math.min(520, from - b.y))
      b.el.classList.add('row-moves')
      b.el.style.zIndex = a ? (dy > 0 ? '3' : '2') : '1'
      const run = play(b.el, [{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: `translateY(${(-dy * 0.01).toFixed(1)}px)`, offset: 0.72, easing: 'ease-in-out' }, { transform: 'none' }], {
        duration: 420,
        delay: Math.min(turn++, 5) * 14,
        easing: 'cubic-bezier(0.3, 0.75, 0.2, 1)',
      })
      const rest = () => {
        b.el.classList.remove('row-moves')
        b.el.style.zIndex = ''
      }
      if (run) run.onfinish = rest
      else rest()
    }
  }, [list, order])
}

/* ---------- The setup ---------- */

/** The step bar: the ink is poured on to the next bar with the orange dot at its head; Back draws it in again. */
export function Pour({ step, children }: { step: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useKept('setup-step', step, (now, before) => {
    const line = box.current?.querySelector<HTMLElement>('div[aria-hidden]')
    if (!line || calm()) return
    const bars = Array.from(line.children) as HTMLElement[]
    const on = now > before
    const first = Math.min(now, before)
    const last = Math.max(now, before) - 1
    if (!bars[first] || !bars[last]) return
    const span = 360
    line.classList.add('pouring')
    const made: Element[] = []
    for (let i = first; i <= last; i++) {
      const cover = document.createElement('i')
      cover.className = on ? 'pour-dry' : 'pour-ink'
      bars[i].appendChild(cover)
      made.push(cover)
      const turn = on ? i - first : last - i
      play(cover, [{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: span, delay: 140 + turn * span, easing: 'cubic-bezier(0.45, 0, 0.35, 1)', fill: 'both' })
    }
    const end = (i: number) => bars[i].offsetLeft + bars[i].offsetWidth
    const dot = document.createElement('i')
    dot.className = 'pour-dot'
    line.appendChild(dot)
    made.push(dot)
    const from = on ? bars[first].offsetLeft : end(last)
    const to = on ? end(last) : bars[first].offsetLeft
    const ms = span * (last - first + 1)
    play(dot, [{ transform: `translateX(${from}px) scale(0)` }, { transform: `translateX(${from}px) scale(1.15)` }], { duration: 140, easing: 'ease-out', fill: 'backwards' })
    play(dot, [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], { duration: ms, delay: 140, easing: 'cubic-bezier(0.45, 0, 0.35, 1)', fill: 'forwards' })
    const sink = play(dot, [{ transform: `translateX(${to}px)` }, { transform: `translateX(${to}px) scale(1.5, 0.7)`, offset: 0.35 }, { transform: `translateX(${to}px) scale(0)` }], { duration: 200, delay: 140 + ms, easing: 'ease-in', fill: 'forwards' })
    const clear = () => {
      made.forEach((m) => m.remove())
      line.classList.remove('pouring')
    }
    if (sink) sink.onfinish = clear
    setTimeout(clear, ms + 900)
  })
  return <div ref={box}>{children}</div>
}

/** A step's screen comes in from the side the seller is going to (Back: from the other), all of it at once; its bar stays. */
export function useStepIn(screen: RefObject<HTMLElement | null>, step: number) {
  useKept('setup-screen', step, (now, before) => {
    const side = now > before ? 1 : -1
    // At once: the page's smooth way up would mix with the screen coming in from its side.
    scrollTo({ top: 0, behavior: 'instant' })
    Array.from(screen.current?.children ?? []).forEach((el, i) => {
      if (i) play(el, [{ transform: `translateX(${side * 36}px)`, opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 60, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)' })
    })
  })
}

/**
 * A detail the preview phone takes while the seller types (the photo, the kind of business, how to pay): what was there
 * when the screen was drawn is simply there; what comes later is put in its place.
 */
export function useLate() {
  const late = useRef(false)
  useLayoutEffect(() => {
    // After the first paint, so a step that opens with its saved details doesn't play them.
    const id = setTimeout(() => (late.current = true), 400)
    return () => clearTimeout(id)
  }, [])
  return late
}
export function Take({ late, how = 'pop', className = '', children }: { late: RefObject<boolean>; how?: 'pop' | 'drop'; className?: string; children: ReactNode }) {
  const [cls] = useState(() => (late.current ? `take-${how}` : ''))
  const box = useRef<HTMLSpanElement>(null)
  // A photo falls once it can be seen: on a slow line it waits for its picture, a second and a half at most.
  useLayoutEffect(() => {
    const el = box.current
    const img = el?.querySelector('img')
    if (!cls || how !== 'drop' || !el || !img || img.complete) return
    const fall = () => (el.style.animationPlayState = '')
    el.style.animationPlayState = 'paused'
    img.addEventListener('load', fall, { once: true })
    img.addEventListener('error', fall, { once: true })
    const id = setTimeout(fall, 1500)
    return () => clearTimeout(id)
  }, [cls, how])
  return (
    <span ref={box} className={`${className} ${cls}`}>
      {children}
    </span>
  )
}

/**
 * "Your shop is live": the duka's shutter, with the shop's name painted on it, is down over the link card. The orange
 * dot is its lock: it springs off, the shutter rolls up with a rattle, and the dot comes down on "Live". Once, and the
 * card's buttons work from the start (nothing here takes a tap).
 */
const lifted = new Set<string>()
export function Shutter({ id, name }: { id: string; name: string }) {
  const [closed, setClosed] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  useKept(`shutter:${id}`, true, () => {}, () => {
    if (lifted.has(id) || calm() || document.hidden) return
    lifted.add(id)
    setClosed(true)
  })
  useLayoutEffect(() => {
    const root = box.current
    if (!closed || !root) return
    const card = root.parentElement!
    const live = card.querySelector<HTMLElement>('.signal')
    const door = root.querySelector<HTMLElement>('.duka-door')!
    const lock = root.querySelector<HTMLElement>('.duka-lock')!
    const c = card.getBoundingClientRect()
    const s = live?.getBoundingClientRect()
    const h = c.height
    const at = { x: c.width / 2, y: h - 17 }
    const to = s ? { x: s.left - c.left + s.width / 2, y: s.top - c.top + s.height / 2 } : { x: 28, y: 36 }
    const OPEN = 640
    const ROLL = 780
    const up = (share: number) => ({ transform: `translateY(${(-share * h).toFixed(1)}px)` })
    play(
      door,
      [
        { ...up(0), easing: 'ease-out' },
        { transform: 'translateY(3px)', offset: 0.05, easing: 'cubic-bezier(0.5, 0, 0.5, 1)' },
        // A push, a catch, then it runs: a shutter never goes up in one smooth pull.
        { ...up(0.13), offset: 0.2, easing: 'cubic-bezier(0.3, 0, 0.7, 1)' },
        { ...up(0.17), offset: 0.3, easing: 'cubic-bezier(0.5, 0, 0.45, 1)' },
        { ...up(1.02), offset: 0.84, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        { ...up(0.985), offset: 0.92, easing: 'ease-in-out' },
        up(1.02),
      ],
      { duration: ROLL, delay: OPEN, easing: 'linear', fill: 'both' },
    )
    // The lock: it shakes, springs open upwards, hangs over the card and falls on its place beside "Live".
    const p = (x: number, y: number, more = '') => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) ${more}` })
    const total = OPEN + ROLL + 60
    const o = (ms: number) => ms / total
    play(
      lock,
      [
        { ...p(at.x, at.y) },
        { ...p(at.x, at.y), offset: o(270) },
        { ...p(at.x - 3, at.y), offset: o(330) },
        { ...p(at.x + 3, at.y), offset: o(385) },
        { ...p(at.x - 2, at.y), offset: o(440) },
        { ...p(at.x, at.y + 2, 'scale(1.2, 0.78)'), offset: o(520), easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
        { ...p(at.x + (to.x - at.x) * 0.42, to.y - 46, 'scale(0.94, 1.08)'), offset: o(980), easing: 'cubic-bezier(0.4, 0, 0.7, 0.6)' },
        { ...p(to.x, to.y - 34, 'scale(0.7)'), offset: o(1320), easing: 'cubic-bezier(0.6, 0, 1, 0.7)' },
        { ...p(to.x, to.y, 'scale(0.5)') },
      ],
      { duration: total, easing: 'ease-in-out', fill: 'both' },
    )
    if (live) live.style.visibility = 'hidden'
    const landed = setTimeout(() => {
      if (live) live.style.visibility = ''
      lock.style.visibility = 'hidden'
      play(live, [{ transform: 'scale(1.6, 0.6) translateY(2px)' }, { transform: 'translateY(-9px) scale(0.92, 1.1)', offset: 0.36 }, { transform: 'scale(1.3, 0.8)', offset: 0.68 }, { transform: 'none' }], { duration: 460, easing: 'ease-in-out' })
    }, total)
    const done = setTimeout(() => setClosed(false), total + 480)
    return () => {
      clearTimeout(landed)
      clearTimeout(done)
      if (live) live.style.visibility = ''
    }
  }, [closed])
  if (!closed) return null
  return (
    <span ref={box} className="duka-shutter" aria-hidden>
      <span className="duka-hole">
        <span className="duka-door">
          <span className="display text-40">{name}</span>
        </span>
      </span>
      <span className="duka-lock" />
    </span>
  )
}
