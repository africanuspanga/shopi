import { MapPin } from 'lucide-react'
import { useRef } from 'react'
import { calm, play, useChange } from '#/lib/motion'

/**
 * The order's road on the seller's order page, edge to edge of its card: the open parcel waits at the shop until it is
 * packed and sent, the rider takes it along the road, and it is set down at the buyer's pin. The rider is the i of the
 * logo: a body with the orange dot for a head. Marking the order as sent or delivered plays that part once; a page that
 * opens on an order simply shows where it is.
 */
export type TripStop = 'confirmed' | 'dispatched' | 'delivered'

const HALF = 0.5
const smooth = (u: number) => u * u * (3 - 2 * u)

export function Trip({ stop }: { stop: TripStop }) {
  const box = useRef<HTMLDivElement>(null)
  useChange(stop, (now, before) => ride(box.current, before, now))
  return (
    <div ref={box} data-stop={stop} className="trip -mx-6" aria-hidden>
      <span className="trip-road" />
      <span className="trip-road trip-done" />
      <span data-part="pin" className="trip-pin">
        <MapPin size={20} strokeWidth={1.75} />
      </span>
      <span data-part="rider" className="trip-rider">
        <Rider />
      </span>
      <span data-part="parcel" className="trip-parcel">
        <Parcel />
      </span>
    </div>
  )
}

function Parcel() {
  return (
    <svg width="26" height="30" viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 11h20v14.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 3 25.5Z" fill="var(--color-card)" />
      <path data-part="tape" className="trip-tape" d="M13 11v5" />
      <path data-part="tick" className="trip-tick" d="m9 20.2 2.8 2.8 5.2-5.6" />
      <path data-part="flap-l" className="trip-flap trip-flap-l" d="M3 11h10" />
      <path data-part="flap-r" className="trip-flap trip-flap-r" d="M23 11H13" />
    </svg>
  )
}

function Rider() {
  const wheel = (x: number) => (
    <g data-part="wheel" className="trip-wheel">
      <circle cx={x} cy="35" r="6.4" fill="var(--color-card)" strokeWidth="2.25" />
      <path d={`M${x} 31.4v7.2`} strokeWidth="1.75" />
    </g>
  )
  return (
    <svg width="60" height="43" viewBox="0 0 60 43" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {wheel(12)}
      {wheel(47)}
      <g data-part="body" className="trip-body">
        {/* The bike: its rack, seat, engine and fork. */}
        <path d="M5 25.5h21" strokeWidth="2.25" />
        <path d="M12 35l5-9h13l3.5 4.5 6.5-9.5" strokeWidth="2.25" />
        <path d="M20 27.5h12l3 6h-13z" fill="currentColor" strokeWidth="1.75" />
        <path d="M47 35 39.5 18.5h-3" strokeWidth="2.25" />
        {/* The rider: leg, back, arm. The head is the orange dot. */}
        <path d="M27 24l6 3-1.5 6h3" strokeWidth="3.5" />
        <path d="M27 23.5 30 13" strokeWidth="6.5" />
        <path d="M31 13.5l3.5 5h4" strokeWidth="2.750" />
        <circle cx="32" cy="4.8" r="4.3" fill="var(--color-moto)" stroke="none" />
      </g>
    </svg>
  )
}

/** Plays the way from one stop to the next. Every part follows one path, worked out beforehand, so nothing is read on the way. */
function ride(root: HTMLElement | null, before: TripStop, now: TripStop) {
  if (!root || calm()) return
  const order: TripStop[] = ['confirmed', 'dispatched', 'delivered']
  if (order.indexOf(now) <= order.indexOf(before)) return
  const w = root.clientWidth
  const part = (name: string) => root.querySelector(`[data-part="${name}"]`)
  const rider = part('rider')
  const parcel = part('parcel')
  // Where the rack is, across the road: the parcel's three stops (see app.css), and off the card at both ends.
  const start = 24
  const mid = w * HALF - 34
  const end = w - 24 - 26 - 26
  const RACK = 1
  const off = 66
  const from = before === 'confirmed' ? -off - 14 : mid
  const to = now === 'dispatched' ? mid : w + 8
  const ms = before === 'confirmed' && now === 'delivered' ? 1250 : before === 'confirmed' ? 1080 : 820
  // In from the side it brakes to a stop; from a standstill it pulls away; both, it passes through.
  const drive = (u: number) => (now === 'dispatched' ? 1 - (1 - u) ** 2.3 : before === 'dispatched' ? u ** 1.9 : u)
  const N = 32
  const wait = before === 'confirmed' ? 130 : 60
  const xs = Array.from({ length: N + 1 }, (_, i) => from + (to - from) * drive(i / N))
  const last = xs[N]
  const o = { duration: ms, delay: wait, easing: 'linear', fill: 'both' as const }
  const px = (v: number) => `${v.toFixed(1)}px`

  // Leaning back as it pulls away, forward as it brakes: from how the speed changes.
  const speed = xs.map((x, i) => (i ? x - xs[i - 1] : xs[1] - xs[0]))
  play(rider, xs.map((x) => ({ transform: `translateX(${px(x - (now === 'dispatched' ? mid : last))})` })), o)
  const lean = (i: number) => Math.max(-9, Math.min(7, ((speed[Math.max(0, i - 1)] - speed[Math.min(N, i + 1)]) / (w / N)) * 34))
  play(part('body'), [...xs.map((_, i) => ({ transform: `rotate(${lean(i).toFixed(2)}deg)`, offset: (i / N) * 0.8 })), { transform: now === 'dispatched' ? 'rotate(-2.5deg)' : 'none', offset: 0.89 }, { transform: 'none' }], { ...o, duration: ms * 1.25 })
  for (const wheel of root.querySelectorAll('[data-part="wheel"]')) play(wheel, xs.map((x) => ({ transform: `rotate(${(((x - last) / 6.4) * 57.3).toFixed(0)}deg)` })), o)

  // The parcel: it waits, hops on the rack as the bike comes by, rides, and hops off at the pin.
  const on = before === 'confirmed' ? xs.findIndex((x) => x + RACK >= start) : 0
  const drop = now === 'delivered' ? xs.findIndex((x) => x + RACK >= end) : N + 1
  const HOP = 6
  const RIDE = -17
  const home = now === 'dispatched' ? mid + RACK : end
  const path = xs.map((x, i) => {
    const spot = before === 'confirmed' ? start : mid + RACK
    let at = i < on ? spot : x + RACK
    let y = before === 'confirmed' ? (i <= on - HOP ? 0 : RIDE * smooth(Math.min(1, (i - on + HOP) / HOP)) - Math.sin(Math.PI * Math.min(1, (i - on + HOP) / HOP)) * 9) : RIDE
    let turn = 0
    if (i > drop) {
      const u = Math.min(1, (i - drop) / HOP)
      at = xs[drop] + RACK + (end - xs[drop] - RACK) * smooth(u)
      y = RIDE * (1 - u * u) - Math.sin(Math.PI * u) * 8
      turn = Math.sin(Math.PI * u) * 10
    }
    return { transform: `translate(${px(at - home)}, ${px(y - (now === 'dispatched' ? RIDE : 0))}) rotate(${turn.toFixed(1)}deg)` }
  })
  play(parcel, path, o)
  const flap = (side: 1 | -1) => [{ transform: `rotate(${side * -125}deg)` }, { transform: `rotate(${side * 6}deg)`, offset: 0.7 }, { transform: 'none' }]
  if (before === 'confirmed') {
    // Packed first: the flaps fall shut and the box gives.
    play(part('flap-l'), flap(1), { duration: 200, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' })
    play(part('flap-r'), flap(-1), { duration: 200, delay: 60, easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)' })
    play(part('tape'), [{ opacity: 0 }, { opacity: 0 }], { duration: 220 })
    play(parcel?.firstElementChild, [{ transform: 'none' }, { transform: 'scale(1.07, 0.88)', offset: 0.4 }, { transform: 'none' }], { duration: 240, delay: 190, easing: 'ease-out' })
  }

  // The road behind it is travelled: the ink follows the rack.
  const share = (x: number) => Math.max(0, Math.min(1, (x + 14) / w))
  const done = root.querySelector('.trip-done')
  play(done, xs.map((x) => ({ clipPath: `inset(0 ${((1 - (now === 'delivered' && x + RACK > end ? share(end + 26) : share(x))) * 100).toFixed(1)}% 0 0)` })), o)

  if (now === 'delivered') {
    // Set down: the box gives where it lands, the pin feels it, and the check is drawn on it.
    const lands = wait + (Math.min(N, drop + HOP) / N) * ms
    play(parcel?.firstElementChild, [{ transform: 'none' }, { transform: 'scale(1.16, 0.78)', offset: 0.28 }, { transform: 'scale(0.95, 1.06)', offset: 0.62 }, { transform: 'none' }], { duration: 340, delay: lands, easing: 'ease-in-out' })
    play(part('pin'), [{ transform: 'none' }, { transform: 'translateY(-9px) scale(0.96, 1.06)', offset: 0.38, easing: 'ease-in' }, { transform: 'scale(1.12, 0.84)', offset: 0.72 }, { transform: 'none' }], { duration: 420, delay: lands + 20, easing: 'ease-out' })
    play(part('tick'), [{ strokeDashoffset: 14 }, { strokeDashoffset: 0 }], { duration: 240, delay: lands + 170, easing: 'cubic-bezier(0.4, 0, 0.3, 1)' })
  }
}
