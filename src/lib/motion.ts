import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'

/**
 * Shopi's motion (DESIGN.md, "Motion"). Things move like things in a shop: a bag has weight and swings from its handles,
 * a tag hangs from a string, a receipt feeds out and tears, the orange dot lands. Every movement answers something that
 * happened. The same springs are in styles.css as --ease-snap, --ease-land and --ease-swing (a damped spring sampled 28
 * times: damping 0.72 at 26, 0.62 at 17, 0.3 at 11).
 */
export const SPRING = {
  snap: { duration: 310, easing: 'linear(0, 0.036, 0.125, 0.243, 0.372, 0.499, 0.617, 0.721, 0.808, 0.879, 0.934, 0.974, 1.003, 1.022, 1.033, 1.038, 1.038, 1.036, 1.032, 1.028, 1.023, 1.018, 1.013, 1.01, 1.007, 1.004, 1.002, 1.001, 1)' },
  land: { duration: 551, easing: 'linear(0, 0.049, 0.167, 0.321, 0.484, 0.639, 0.774, 0.883, 0.966, 1.024, 1.06, 1.079, 1.084, 1.079, 1.069, 1.056, 1.043, 1.03, 1.019, 1.009, 1.003, 0.998, 0.995, 0.993, 0.993, 0.993, 0.994, 0.995, 1)' },
  swing: { duration: 1760, easing: 'linear(0, 0.201, 0.635, 1.058, 1.316, 1.367, 1.263, 1.095, 0.949, 0.871, 0.868, 0.916, 0.979, 1.029, 1.051, 1.046, 1.026, 1.003, 0.986, 0.981, 0.984, 0.993, 1.001, 1.006, 1.007, 1.005, 1.002, 0.999, 1)' },
} as const

/** The visitor asked their phone for less movement: then things are simply where they end up. */
export const calm = () => typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Plays an animation in the browser's own engine (off the main thread for transform and opacity). Null when there is
 * nothing to play it on or the visitor wants calm. Nothing is left on the element afterwards, so a `fixed` child is safe.
 */
export function play(el: Element | null | undefined, frames: Keyframe[] | PropertyIndexedKeyframes, o: KeyframeAnimationOptions = {}) {
  if (!el || !el.animate || calm()) return null
  const spring = { duration: SPRING.land.duration, easing: SPRING.land.easing }
  try {
    return el.animate(frames, { fill: 'backwards', ...spring, ...o })
  } catch {
    // An old browser without linear(): the same movement on the plain curve.
    return el.animate(frames, { fill: 'backwards', duration: 420, ...o, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
  }
}

/** True once the element has been on screen; it never goes back, so scrolling up doesn't replay anything. */
export function useSeen<T extends Element>(margin = '0px 0px -15% 0px'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current || seen) return
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setSeen(true), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen, margin])
  return [ref, seen]
}

/** The value it had on the last render: what a figure or a count rolls from. */
export function useBefore<T>(value: T) {
  const [pair, setPair] = useState<[T, T]>([value, value])
  if (pair[1] !== value) setPair([pair[1], value])
  return pair[1] === value ? pair[0] : pair[1]
}

/** Runs once per frame until `step` returns false. Stops by itself when the tab is hidden or the returned function is called. */
export function frames(step: (dt: number, t: number) => boolean | void) {
  if (calm()) return () => {}
  let id = 0
  let last = 0
  const start = performance.now()
  const run = (t: number) => {
    const dt = Math.min(0.032, (t - (last || t)) / 1000)
    last = t
    if (step(dt, (t - start) / 1000) !== false) id = requestAnimationFrame(run)
  }
  id = requestAnimationFrame(run)
  return () => cancelAnimationFrame(id)
}

/**
 * Runs once each time `value` changes, before the screen is painted, with the value it had. Never on the first paint: what
 * the page opened with is simply there.
 */
export function useChange<T>(value: T, run: (now: T, before: T) => void) {
  const held = useRef(value)
  useLayoutEffect(() => {
    const before = held.current
    if (Object.is(before, value)) return
    held.current = value
    run(value, before)
  })
}

/** What was last on the screen, in this browser's memory only (the server never runs a layout effect); a reload clears it. */
const kept = new Map<string, unknown>()

/**
 * Like `useChange`, and with a `key` it also remembers from one screen to the next: a seller who confirms a payment and
 * comes back to Home sees the day's sales move from what they last read there. `first` runs when nothing was kept yet.
 * `run`'s third argument: how long to wait, so the screen it came back on has arrived before anything on it moves.
 */
export function useKept<T>(key: string | undefined, value: T, run: (now: T, before: T, wait: number) => void, first?: () => void) {
  const text = JSON.stringify(value)
  const last = useRef<{ text: string; value: T } | null>(null)
  const born = useRef(0)
  useLayoutEffect(() => {
    const here = last.current
    if (here?.text === text) return
    const at = performance.now()
    born.current ||= at
    last.current = { text, value }
    const had = !!here || (!!key && kept.has(key))
    const before = here ? here.value : (kept.get(key ?? '') as T)
    if (key) kept.set(key, value)
    if (!had) first?.()
    else if (JSON.stringify(before) !== text) run(value, before, key ? Math.max(0, ARRIVE - (at - born.current)) : 0)
  })
}

/** A screen has risen into place by then (`.rise`). */
const ARRIVE = 320

const rolling = new WeakMap<Element, { stop: () => void; at: number }>()

/**
 * The figures in `el` turn to their new value like the wheels of a till: `el` already holds the new text, `from` is what it
 * said. Only the digits that changed turn, the last ones first, up when the figure rose and down when it fell. The new
 * text stays in the page all along (unseen while the wheels turn), so the width is right at once and a screen reader only
 * meets the final figure. A value that changes again within a quarter of a second (a finger on a chart) is just shown.
 * `lead`: how long the old figure stands before the wheels turn.
 */
export function roll(el: HTMLElement | null, from: string, lead = 0) {
  const node = el?.firstChild
  if (!el || !(node instanceof Text) || calm() || document.hidden) return
  const now = performance.now()
  const last = rolling.get(el)
  last?.stop()
  rolling.set(el, { stop: () => {}, at: now })
  const to = node.data
  // Other words around the figure (the app's language changed): it is another line, not a figure that turned.
  const words = (s: string) => s.replace(/[^\p{L}]/gu, '')
  if (to === from || (last && now - last.at < 260) || words(to) !== words(from)) return
  const size = (s: string) => Number(s.replace(/[^\d.]/g, ''))
  const up = size(to) >= size(from)
  const zoom = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1
  const spots = (text: string) => {
    node.data = text
    const r = document.createRange()
    return Array.from(text, (ch, i) => {
      r.setStart(node, i)
      r.setEnd(node, i + 1)
      const b = r.getBoundingClientRect()
      return { ch, x: b.left / zoom, y: b.top / zoom, w: b.width / zoom, h: b.height / zoom }
    }).reverse()
  }
  const was = spots(from)
  const is = spots(to)
  const box = el.getBoundingClientRect()
  const left = box.left / zoom
  const top = box.top / zoom
  if (!is[0]?.h) return
  const pad = 8
  const layer = document.createElement('span')
  layer.setAttribute('aria-hidden', 'true')
  layer.className = 'roll'
  layer.style.cssText = `left:${-pad}px;top:${is[0].y - top}px;width:${box.width / zoom + pad * 2}px;height:${is[0].h}px;line-height:${is[0].h}px`
  let end = 0
  let wheel = 0
  const moves: [HTMLElement, Keyframe[], KeyframeAnimationOptions][] = []
  for (let i = 0; i < Math.max(is.length, was.length); i++) {
    const n = is[i]
    const o = was[i]
    const at = n ?? o
    const h = at.h
    const cell = document.createElement('span')
    cell.style.cssText = `left:${at.x - left + pad}px;width:${at.w}px`
    const digit = /\d/.test(at.ch) && (!n || !o || /\d/.test(o.ch))
    // Where it stood in the old figure: it slides over as its neighbours get wider or narrower.
    if (n && o && Math.abs(o.x + o.w / 2 - n.x - n.w / 2) > 0.3)
      moves.push([cell, [{ transform: `translateX(${o.x + o.w / 2 - n.x - n.w / 2}px)` }, { transform: 'none' }], { duration: 340, delay: lead, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }])
    if (n && o && n.ch === o.ch) cell.textContent = n.ch
    else if (!digit || !n || !o) {
      // A digit or a comma the figure gained or lost: it comes in with the wheels or goes out with them.
      cell.textContent = at.ch
      const away = `translateY(${(n ? up : !up) ? h * 0.8 : -h * 0.8}px)`
      const wait = lead + Math.min(wheel, 6) * 45
      moves.push([cell, n ? [{ transform: away, opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ transform: 'none', opacity: 1 }, { transform: away, opacity: 0 }], { duration: 320, delay: wait, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }])
      end = Math.max(end, wait + 320)
    } else {
      const a = Number(o.ch)
      const b = Number(n.ch)
      const steps = (up ? b - a + 10 : a - b + 10) % 10
      const strip = document.createElement('span')
      const faces = Array.from({ length: steps + 1 }, (_, k) => (up ? a + k : a - k + 10) % 10)
      for (const f of up ? faces : faces.reverse()) {
        const face = document.createElement('span')
        face.textContent = String(f)
        face.style.height = `${h}px`
        strip.appendChild(face)
      }
      cell.appendChild(strip)
      const y = (up ? 1 : -1) * steps * h
      const start = up ? 0 : -steps * h
      const wait = lead + wheel * 45
      const ms = 440 + steps * 38
      // The wheel runs a hair past its figure and drops back into it.
      moves.push([
        strip,
        [
          { transform: `translateY(${start}px)`, easing: 'cubic-bezier(0.2, 0.75, 0.3, 1)' },
          { transform: `translateY(${start - y - (up ? 1 : -1) * h * 0.07}px)`, offset: 0.78, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
          { transform: `translateY(${start - y}px)` },
        ],
        { duration: ms, delay: wait, fill: 'both' },
      ])
      end = Math.max(end, wait + ms)
      wheel++
    }
    layer.appendChild(cell)
  }
  el.dataset.rolling = ''
  el.appendChild(layer)
  for (const [part, steps, o] of moves) part.animate(steps, o)
  const stop = () => {
    clearTimeout(id)
    layer.remove()
    delete el.dataset.rolling
  }
  const id = setTimeout(stop, end + 40)
  rolling.set(el, { stop, at: now })
}

/**
 * The orange dot arrives: it drops in from above, squashes where it hits, hops once and stays. What it lands on (`under`)
 * gives a little under it. `drop` is how far it falls.
 */
export function land(el: Element | null | undefined, under?: Element | null, drop = 30) {
  play(
    el,
    [
      { transform: `translateY(${-drop}px) scale(0.86, 1.2)`, opacity: 0, easing: 'cubic-bezier(0.55, 0, 0.9, 0.5)' },
      { opacity: 1, offset: 0.12 },
      { transform: 'none', offset: 0.32, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
      { transform: 'translateY(12%) scale(1.42, 0.6)', offset: 0.43, easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
      { transform: `translateY(${-drop * 0.22}px) scale(0.94, 1.08)`, offset: 0.62, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' },
      { transform: 'none', offset: 0.8, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
      { transform: 'translateY(5%) scale(1.14, 0.86)', offset: 0.88, easing: 'ease-out' },
      { transform: 'none' },
    ],
    { duration: 680, easing: 'linear' },
  )
  play(
    under,
    [
      { transform: 'none', easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
      { transform: 'translateY(2.5px) rotate(4deg)', offset: 0.24, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
      { transform: 'translateY(-0.5px) rotate(-1.5deg)', offset: 0.62, easing: 'ease-in-out' },
      { transform: 'none' },
    ],
    { duration: 420, delay: 218, easing: 'linear' },
  )
}

/**
 * A picture that plays when somebody first sees it (the landing page's). The server draws it finished, and that is what
 * shows until scripts run, with calm, and when it was already on screen as the page opened: `still`. Otherwise it goes
 * back to its start while it is still below the screen (`wait`) and plays when `share` of it is in view (`go`). `again`
 * plays it once more, for a tap; `run` counts the plays (a `key` for the part to start afresh).
 */
export function useStage<T extends HTMLElement>(share = 0.5) {
  const ref = useRef<T>(null)
  const [[stage, run], set] = useState<['still' | 'wait' | 'go', number]>(['still', 0])
  useEffect(() => {
    const el = ref.current
    if (!el || calm() || el.getBoundingClientRect().top < innerHeight) return
    set(['wait', 0])
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        set(['go', 1])
      },
      // Above the phone's floating capsule, not behind it.
      { threshold: share, rootMargin: '0px 0px -88px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [share])
  const again = () => !calm() && set(([, n]) => ['go', n + 1])
  return { ref, stage, run, again }
}
