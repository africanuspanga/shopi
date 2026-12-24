import { ChevronDown, CircleCheck } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { Wordmark } from '#/components/ui'
import { useT } from '#/lib/i18n'
import { SPRING, calm, play, useStage } from '#/lib/motion'

/* The landing page's own moving parts (its CSS is in motion/landing.css; the coded pictures are in showcase.tsx). */

const FALL = 'cubic-bezier(0.333, 0, 0.667, 0.333)' // y = t²: what gravity does
const RISE = 'cubic-bezier(0.333, 0.667, 0.667, 1)' // the same, slowing down on the way up

/**
 * The page ends on the logo, and the logo's dot arrives: it falls from above the screen, squashes on the stem of the i,
 * the letters are pressed a hair (the i most, the s last and least), it bounces twice and stays above the i. Once, when
 * the logo is first seen; a tap makes the dot jump. It is Shopi's own logo at rest (the dot is only taken out of the SVG).
 */
export function ClosingMark() {
  const { ref, stage } = useStage<HTMLDivElement>(0.6)
  const dot = useRef<HTMLSpanElement>(null)
  const busy = useRef(0)

  const drop = (jump: boolean) => {
    const el = dot.current
    if (!el || calm() || performance.now() < busy.current) return
    const box = el.getBoundingClientRect()
    const d = box.width
    const gap = d * 0.1514 // from the dot at rest to the top of the i
    const height = jump ? d * 0.9 + 14 : box.bottom + 20
    const first = jump ? Math.max(150, 90 + d) : 520
    // Everything after the first fall keeps that fall's gravity, so a bounce takes the time it should.
    const g = height / (first * first)
    const hop = jump ? d * 0.28 : d * 0.55 + 22
    const up = Math.sqrt(hop / g)
    const steps: [number, string, string][] = jump
      ? [
          [0, 'none', 'ease-out'],
          [90, `translateY(${gap}px) scale(1.16, 0.82)`, 'cubic-bezier(0.4, 0, 1, 1)'],
          [30, `translateY(${gap}px) scale(0.95, 1.07)`, RISE],
          [first, `translateY(${gap - height}px)`, FALL],
          [first, `translateY(${gap}px) scale(0.95, 1.07)`, 'ease-out'],
        ]
      : [
          [0, `translateY(${gap - height}px)`, FALL],
          [first, `translateY(${gap}px) scale(0.92, 1.1)`, 'ease-out'],
        ]
    const hit = steps.reduce((sum, [ms]) => sum + ms, 0)
    steps.push(
      [48, `translateY(${gap + d * 0.09}px) scale(1.26, 0.66)`, 'cubic-bezier(0.4, 0, 0.9, 0.7)'],
      [62, `translateY(${gap}px) scale(0.95, 1.08)`, RISE],
      [up, `translateY(${gap - hop}px)`, FALL],
      [up, `translateY(${gap}px) scale(0.98, 1.03)`, 'ease-out'],
      [42, `translateY(${gap + d * 0.03}px) scale(1.12, 0.86)`, 'ease-in'],
      [48, `translateY(${gap}px)`, 'cubic-bezier(0.2, 0.5, 0.4, 1)'],
      // The last hop ends in its place above the i.
      [130, `translateY(${-d * 0.1}px)`, 'cubic-bezier(0.4, 0, 0.5, 1)'],
      [170, 'none', 'linear'],
    )
    const total = steps.reduce((sum, [ms]) => sum + ms, 0)
    let at = 0
    const frames = steps.map(([ms, transform, easing]) => ({ transform, easing, offset: Math.min(1, (at += ms) / total) }))
    play(el, frames, { duration: total, easing: 'linear' })
    busy.current = performance.now() + total
    // The letters, in the logo's own units: the nearer to the dot, the sooner and the deeper.
    const again = hit + 110 + 2 * up
    Array.from(ref.current?.querySelectorAll('path') ?? [])
      .reverse()
      .forEach((letter, i) => {
        const deep = [2.9, 1.7, 1.1, 0.7, 0.45][i] * (jump ? 0.6 : 1)
        play(letter, [{ translate: '0 0', easing: 'ease-out' }, { translate: `0 ${deep}px`, offset: 0.14, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' }, { translate: `0 ${-deep * 0.24}px`, offset: 0.5, easing: 'ease-in-out' }, { translate: '0 0' }], { delay: hit + i * 30, duration: 420, easing: 'linear', fill: 'none' })
        if (i < 2) play(letter, [{ translate: '0 0' }, { translate: `0 ${deep * 0.3}px`, offset: 0.25 }, { translate: '0 0' }], { delay: again + i * 30, duration: 210, easing: 'ease-in-out', fill: 'none' })
      })
  }

  // The dot is out of sight only while the logo is still below the screen.
  useEffect(() => {
    if (stage === 'go') drop(false)
  }, [stage])

  return (
    <div ref={ref} aria-hidden className="relative" onClick={() => drop(true)}>
      <Wordmark className="block h-auto w-full text-white" title="" dot="transparent" />
      <span ref={dot} className={`closing-dot absolute top-0 aspect-square origin-bottom rounded-full bg-moto ${stage === 'wait' ? 'opacity-0' : ''}`} />
    </div>
  )
}

/** A price on the wheels of a till: they spin up when it is first seen and stop from left to right. A tap spins them again. */
export function Till({ price }: { price: number }) {
  const { ref, stage, run, again } = useStage<HTMLSpanElement>(1)
  const text = price.toLocaleString('en-US')
  let n = 0
  return (
    <span ref={ref} className="till" onClick={again}>
      {stage === 'go' ? (
        <span key={run} aria-label={text} role="img">
          {Array.from(text, (ch, i) => {
            if (!/\d/.test(ch)) return <span key={i}>{ch}</span>
            const last = 10 + Number(ch)
            return (
              <span key={i} className="till-digit" style={{ '--n': n++, '--y': `${(-100 * last) / (last + 1)}%` } as CSSProperties}>
                {ch}
                <span className="till-wheel">
                  {Array.from({ length: last + 1 }, (_, f) => (
                    <span key={f}>{f % 10}</span>
                  ))}
                </span>
              </span>
            )
          })}
        </span>
      ) : (
        text
      )}
    </span>
  )
}

/**
 * The questions as drawers: opening one pulls its answer out from under the question, and everything below is pushed down
 * by it and settles. The page takes its new height at once, and only transforms move; closing runs first, then the height
 * goes. Without scripts, or with less movement asked for, these are the browser's own <details>.
 */
export function Answers({ items }: { items: [string, string][] }) {
  const list = useRef<HTMLDivElement>(null)
  const moving = useRef<{ row: HTMLDetailsElement; close: boolean; end: () => void; turn: () => void } | null>(null)

  const toggle = (e: MouseEvent) => {
    const row = e.currentTarget.parentElement as HTMLDetailsElement
    if (calm() || !list.current || !row.animate) return
    e.preventDefault()
    const m = moving.current
    if (m?.row === row) return m.turn()
    m?.end()
    const close = row.open
    row.open = false
    const small = row.offsetHeight
    row.open = true
    const h = row.offsetHeight - small
    const answer = row.lastElementChild as HTMLElement
    const below: Element[] = []
    for (let next = row.nextElementSibling; next; next = next.nextElementSibling) below.push(next)
    const after = list.current.closest('section')?.nextElementSibling
    if (after) below.push(after)
    const how = (i: number): KeyframeAnimationOptions =>
      close ? { duration: 300, easing: 'linear', fill: 'both' } : { duration: SPRING.land.duration, easing: SPRING.land.easing, delay: Math.min(i, 5) * 14, fill: 'both' }
    // Closing: the drawer goes in, knocks once against the back and stands.
    const shut = (at: (y: number) => Keyframe): Keyframe[] => [
      { ...at(0), easing: 'cubic-bezier(0.5, 0, 0.3, 1)' },
      { ...at(1), offset: 0.7, easing: 'ease-out' },
      { ...at(1 - Math.min(0.06, 4 / h)), offset: 0.84, easing: 'ease-in' },
      at(1),
    ]
    const move = (at: (y: number) => Keyframe) => (close ? shut(at) : [at(1), at(0)])
    const anims = [
      ...below.map((el, i) => play(el, move((y) => ({ transform: `translateY(${-h * y}px)` })), how(i))),
      play(answer, move((y) => ({ clipPath: `inset(0 0 ${h * y}px)` })), how(0)),
      play(answer.firstElementChild, move((y) => ({ transform: `translateY(${-45 * y}%)` })), how(0)),
    ]
    row.toggleAttribute('data-shut', close)
    const state = {
      row,
      close,
      end: () => {
        if (moving.current !== state) return
        moving.current = null
        if (state.close) row.open = false
        row.removeAttribute('data-shut')
        anims.forEach((a) => a?.cancel())
      },
      // Tapped again on the way: it turns round.
      turn: () => {
        state.close = !state.close
        row.toggleAttribute('data-shut', state.close)
        anims.forEach((a) => a?.reverse())
      },
    }
    moving.current = state
    Promise.all(anims.map((a) => a?.finished)).then(state.end, () => {})
  }

  return (
    <div ref={list}>
      {items.map(([q, a]) => (
        <details key={q} className="group border-t border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-17 font-medium [&::-webkit-details-marker]:hidden" onClick={toggle}>
            {q}
            <ChevronDown size={20} strokeWidth={1.75} className="answer-arrow shrink-0 text-muted" />
          </summary>
          <div className="-mt-2">
            <p className="max-w-[60ch] pb-6 text-15 leading-relaxed text-ink-2">{a}</p>
          </div>
        </details>
      ))}
      <div className="border-t border-line" />
    </div>
  )
}

/**
 * What Shopi read from the SMS, as a slip: a printer feeds it out line by line and it tears off, the three checks are
 * ticked, the seller taps "Payment received" and the stamp comes down on it. Tapping the button stamps it again.
 */
export function CheckedSlip() {
  const t = useT()
  const { ref, stage } = useStage<HTMLDivElement>(0.35)
  const [taps, setTaps] = useState(0)
  return (
    <div ref={ref} data-stage={stage} className="checked relative mt-6">
      <span aria-hidden className="print-mouth" />
      <div className="print-gate">
        <div className="print-paper">
          <div key={taps} data-tapped={taps > 0} className="checked-slip">
            <div className="receipt p-6 text-ink">
              <div className="flex items-baseline justify-between">
                <p className="text-15 font-semibold">{t('Shopi checked it')}</p>
                <p className="code text-12 text-muted">#HAN8RG</p>
              </div>
              <ul className="mt-4 space-y-3 text-14">
                {[t('Amount matches the order'), t('Paid to your shop’s name'), t('Transaction never used before')].map((x, i) => (
                  <li key={x} className="flex items-center gap-3">
                    <CircleCheck size={18} strokeWidth={1.75} className="checked-tick shrink-0 text-ok" style={{ '--n': i } as CSSProperties} /> {x}
                  </li>
                ))}
              </ul>
              {/* On a phone the stamp has its own room under the checks; wider, it stands beside them. */}
              <button type="button" className="checked-button mt-20 flex h-12 w-full items-center justify-center rounded-full bg-ink text-15 font-medium text-white sm:mt-6" onClick={() => setTaps(taps + 1)}>
                {t('Payment received')}
              </button>
              <span aria-hidden className="paid" style={{ '--tilt': `${[-9, -5, -13][taps % 3]}deg` } as CSSProperties}>
                <span className="paid-mark display text-24">{t('Paid')}</span>
                <span className="paid-tool" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
