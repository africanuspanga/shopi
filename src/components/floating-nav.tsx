import { Link } from '@tanstack/react-router'
import { useEffect, useLayoutEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { Roll } from '#/components/ui'
import { land, play, useChange } from '#/lib/motion'

/**
 * The floating black capsule at the bottom of phone screens: the seller app, a shop, the landing page.
 * Five slots: two tabs, a white centre circle for the main action, two tabs (three for a shop assistant). The current tab sits on a raised pill
 * with its icon in Moto; it travels to the tab tapped. Phones only; desktop has its own navigation.
 */
export function FloatingNav({ label, slots = 5, children }: { label: string; slots?: 3 | 5; children: ReactNode }) {
  useTypingFlag()
  const row = useTravellingPill()
  return (
    <nav data-floating-nav aria-label={label} className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden">
      {/* Three slots (a tab, the centre action, a tab) for a shop assistant with one part of the shop. */}
      <div ref={row} className={`pointer-events-auto isolate mx-auto grid h-[68px] ${slots === 3 ? 'max-w-[280px] grid-cols-3' : 'max-w-[440px] grid-cols-5'} items-center gap-1 rounded-full bg-ink p-1.5 text-white shadow-[0_0_0_5px_rgb(10_10_10/0.06),0_20px_44px_-14px_rgb(10_10_10/0.6)] ring-1 ring-white/[0.14]`}>
        {children}
      </div>
    </nav>
  )
}

/**
 * On Android the page shrinks when the keyboard opens, so a bar fixed to the bottom jumps up and covers the field being
 * typed in. While a text field has focus, <body data-typing> is set and the capsule slides away (styles.css).
 */
function useTypingFlag() {
  useEffect(() => {
    const typing = (el: Element | null) =>
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement ||
      (el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'file', 'range'].includes(el.type)) ||
      (el instanceof HTMLElement && el.isContentEditable)
    const update = () => document.body.toggleAttribute('data-typing', typing(document.activeElement))
    const later = () => setTimeout(update, 0)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', later)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', later)
      document.body.removeAttribute('data-typing')
    }
  }, [])
}

/**
 * The raised pill sits inside the current tab (so the server draws it in place); when another tab becomes the current one
 * it comes from where it stood: it stretches as it sets off, runs under the white circle and settles.
 */
function useTravellingPill() {
  const row = useRef<HTMLDivElement>(null)
  const last = useRef<{ x: number; from: number; run: Animation | null } | null>(null)
  useLayoutEffect(() => {
    const pill = row.current?.querySelector<HTMLElement>('[data-pill]')
    const tab = pill?.parentElement
    if (!pill || !tab?.offsetWidth) return
    const x = tab.offsetLeft
    const was = last.current
    if (was?.x === x) return
    let from = x
    if (was) {
      // Tapped again on the way: it turns round from where it is.
      const p = was.run?.playState === 'running' ? (was.run.effect?.getComputedTiming().progress ?? 1) : 1
      from = was.x + (was.from - was.x) * (p < 0.42 ? 1 - p * 1.7 : p < 0.76 ? 0.28 - (p - 0.42) * 0.82 : 0)
    }
    const dx = from - x
    const far = Math.min(1, Math.abs(dx) / 160)
    const run = was
      ? play(
          pill,
          [
            { transform: `translateX(${dx}px)`, easing: 'cubic-bezier(0.5, 0, 0.7, 0.8)' },
            { transform: `translateX(${dx * 0.28}px) scale(${1.14 + far * 0.2}, ${0.95 - far * 0.05})`, offset: 0.42, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' },
            { transform: `translateX(${-Math.sign(dx) * 3}px) scale(0.955, 1.02)`, offset: 0.76, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
            { transform: 'none' },
          ],
          { duration: 420, easing: 'linear' },
        )
      : null
    last.current = { x, from, run }
  })
  return row
}

/** A page with its own bottom bar (a save bar) hides the capsule while that bar shows. */
export function useHideFloatingNav(hide: boolean) {
  useEffect(() => {
    document.body.toggleAttribute('data-hide-nav', hide)
    return () => {
      document.body.removeAttribute('data-hide-nav')
    }
  }, [hide])
}

type Icon = (props: { size?: number; strokeWidth?: number; className?: string }) => ReactNode

/** Where a slot goes: a route (to), a page anchor or another site (href), or an action (onClick). */
type Target = { to?: string; params?: Record<string, string>; href?: string; onClick?: (e: MouseEvent<HTMLElement>) => void }

function Go({ target, className, label, current, children }: { target: Target; className: string; label?: string; current?: boolean; children: ReactNode }) {
  const aria = { 'aria-label': label, 'aria-current': current ? ('page' as const) : undefined }
  if (target.to)
    return (
      // Routes are passed as plain strings from several places; the router still checks them at runtime.
      <Link to={target.to as '/'} params={target.params as never} className={className} onClick={target.onClick} {...aria}>
        {children}
      </Link>
    )
  if (target.href) {
    const away = /^https?:/.test(target.href)
    return (
      <a href={target.href} className={className} onClick={target.onClick} {...(away ? { target: '_blank', rel: 'noreferrer' } : {})} {...aria}>
        {children}
      </a>
    )
  }
  return (
    <button type="button" className={className} onClick={target.onClick} aria-label={label} aria-pressed={current}>
      {children}
    </button>
  )
}

export function NavTab({ icon: Icon, label, active = false, badge, ...target }: { icon: Icon; label: string; active?: boolean; badge?: ReactNode } & Target) {
  return (
    <Go
      target={target}
      current={active}
      className={`group/tab relative flex h-full min-w-0 flex-col items-center justify-center gap-1 rounded-full text-11 font-medium transition-colors duration-200 ${active ? 'text-white' : 'text-white/55 active:text-white'}`}
    >
      {/* Under the icons and the white circle (the row is its own layer), so it passes behind them. */}
      {active && <span data-pill aria-hidden className="absolute inset-0 -z-10 rounded-full bg-white/[0.09] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),inset_0_1px_0_rgb(255_255_255/0.08)]" />}
      <span className="relative transition-transform duration-[120ms] ease-[var(--ease-out)] group-active/tab:scale-[0.88]">
        <Icon size={20} strokeWidth={active ? 2 : 1.6} className={`transition-colors duration-200 ${active ? 'text-moto-lit' : ''}`} />
        {badge}
      </span>
      <span className="max-w-full truncate px-1">{label}</span>
    </Go>
  )
}

/** The white circle in the middle: the one thing this screen is for (add a product, open the bag, open a shop). */
export function NavCenter({ icon: Icon, label, badge, ...target }: { icon: Icon; label: string; badge?: ReactNode } & Target) {
  return (
    <Go target={target} label={label} className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink transition-transform duration-[120ms] ease-[var(--ease-out)] active:scale-[0.88]">
      <Icon size={24} strokeWidth={2.25} />
      {badge}
    </Go>
  )
}

/** A count on a slot, in the signal colour: items in the bag, payments to check. It lands when it first gets something. */
export function NavCount({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useChange(n, (_, was) => !was && land(ref.current, ref.current?.previousElementSibling, 22))
  if (!n) return null
  return (
    <span ref={ref} className="tnum absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-moto-lit px-1 text-11 font-semibold text-on-moto-lit ring-2 ring-ink">
      <Roll>{n > 99 ? '99+' : n}</Roll>
    </span>
  )
}

/** Something on this tab needs the seller. The dot lands when that number goes up while the app is open, once. */
export function NavDot({ n }: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useChange(n, (now, was) => now > was && land(ref.current, ref.current?.previousElementSibling))
  if (n <= 0) return null
  return <span ref={ref} className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full bg-moto ring-2 ring-ink" />
}
