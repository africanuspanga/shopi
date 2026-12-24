import { Link, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Check, ChevronRight, CircleCheck, CircleHelp, Copy, ImageIcon, Plus, TriangleAlert, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { STATUS_LABEL, imgUrl, type OrderStatus } from '#/lib/format'
import { BOOKING_LABEL, type BookingStatus } from '#/lib/booking'
import { STATE_LABEL, type InvoiceState } from '#/lib/invoice'
import { LANGUAGES, SWAHILI_ENABLED, useLang, useT, type Lang } from '#/lib/i18n'
import { setLang } from '#/lib/api/session'
import { SPRING, calm, play, roll, useChange, useKept } from '#/lib/motion'

let navigated = false

/** Called once by the root: from the first move to another page on, screens that open use the entrance (`useEntrance`). */
export function useWatchNavigation() {
  const router = useRouter()
  useEffect(
    () =>
      router.subscribe('onBeforeNavigate', (e) => {
        if (e.pathChanged && e.fromLocation) navigated = true
      }),
    [router],
  )
}

/**
 * The entrance animation (`.rise`, `.rise-2`, `.rise-3`) for content that may be on the first page a visitor opens.
 * That page arrives drawn by the server, and fading it in would hide it until the phone has run the page's scripts
 * (1.3 s on a slow phone, the shop page's bio): so the first page shows at once, and screens opened after it rise.
 * Read once, when the component mounts.
 */
export function useEntrance(name: 'rise' | 'rise-2' | 'rise-3' = 'rise') {
  const [cls] = useState(() => (navigated ? name : ''))
  return cls
}

/** Page frame. narrow: forms and buyer flows. wide: merchant screens and storefronts. */
export function Page({ children, nav = false, wide = false, className = '' }: { children: ReactNode; nav?: boolean; wide?: boolean; className?: string }) {
  return (
    <div
      className={`mx-auto min-h-dvh w-full px-4 pt-[max(12px,env(safe-area-inset-top))] ${wide ? 'max-w-[1240px] md:px-10 md:pt-10' : 'max-w-[560px] md:pt-10'} ${nav ? 'pb-32 md:pb-16' : 'pb-12'} ${className}`}
    >
      {children}
    </div>
  )
}

export function BackButton({ to, label = 'Back' }: { to: string; label?: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      aria-label={label}
      className="icon-btn"
      onClick={() => (window.history.length > 1 ? router.history.back() : router.navigate({ to }))}
    >
      <ArrowLeft size={18} strokeWidth={1.75} />
    </button>
  )
}

/**
 * The bar at the top of a seller screen on phones: always there, white, 60px, with what comes before the title (a back
 * button, the shop's logo), the title and up to two actions. It sits at the top of a `Page` and stays while the page
 * scrolls. From `md` up, pages show their own header instead.
 */
// A round icon button (`w-10 px-0`) keeps its own padding: with the bar's, its 16 px icon was squeezed to 8.
export function PhoneBar({ lead, title, right }: { lead?: ReactNode; title: ReactNode; right?: ReactNode }) {
  return (
    <div className="sticky top-0 z-30 -mx-4 -mt-[max(12px,env(safe-area-inset-top))] mb-4 border-b border-line bg-card pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex h-[60px] items-center gap-2.5 px-4 [&_.btn]:h-10 [&_.btn:not(.w-10)]:px-4 [&_.btn]:text-14">
        {lead}
        <h1 className="title min-w-0 flex-1 truncate text-20">{title}</h1>
        {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
      </div>
    </div>
  )
}

/**
 * Screen header: optional back button, a title that names the place, and up to two actions. On phones it is the
 * `PhoneBar` with the sub line under it; from `md` up, the large title in the page.
 */
export function TopBar({ title, sub, back, right }: { title: ReactNode; sub?: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <>
      <PhoneBar lead={back && <BackButton to={back} />} title={title} right={right} />
      {sub && <p className="mb-5 text-14 text-pretty text-muted md:hidden">{sub}</p>}
      <PageHead title={title} sub={sub} back={back} right={right} />
    </>
  )
}

/**
 * A seller page's header from md up (DESIGN.md: one page header): the title at 28, a line under it, actions at the
 * right. Phones get PhoneBar instead. TopBar uses it; a page with its own phone bar (Home) uses it directly.
 */
export function PageHead({ title, sub, back, right }: { title: ReactNode; sub?: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <header className="mb-8 hidden min-h-12 items-center gap-3 md:flex">
      {back && <BackButton to={back} />}
      <div className="min-w-0 flex-1">
        <h1 className="title truncate text-28">{title}</h1>
        {sub && <p className="mt-1 line-clamp-2 text-14 text-pretty text-muted">{sub}</p>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-2">{right}</div>}
    </header>
  )
}

/**
 * A card's heading (DESIGN.md: one card title): the title at 15 semibold, an optional line under it at 13 muted, an
 * optional icon before the title and something at the right (a link, a count). Every card titles itself with this.
 */
export function CardHead({ title, sub, icon, right, className = '' }: { title: ReactNode; sub?: ReactNode; icon?: ReactNode; right?: ReactNode; className?: string }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2.5 text-15 font-semibold">
          {icon}
          {title}
        </h2>
        {sub && <p className="mt-1 text-13 leading-5 text-pretty text-muted">{sub}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  )
}

/**
 * A quiet row on Home (DESIGN.md: one notice): something worth doing, never urgent (the plan, notifications, email,
 * the shop score's next step). An icon (or a short figure) in a soft circle, a title and a line under it, then either
 * the whole row opens something (`to` or `onClick`, with a chevron) or it carries buttons (`actions`). `onDismiss`
 * adds "Not now". Rows stack with space-y-3; the row sets no outer margin.
 */
export function Notice({
  icon,
  title,
  sub,
  to,
  onClick,
  actions,
  onDismiss,
  signal = false,
  className = '',
}: {
  icon: ReactNode
  title: ReactNode
  sub?: ReactNode
  to?: string
  onClick?: () => void
  actions?: ReactNode
  onDismiss?: () => void
  signal?: boolean
  className?: string
}) {
  const t = useT()
  const opens = !actions && (!!to || !!onClick)
  const main = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-page text-13 font-semibold text-ink">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-15 font-medium">
          {signal && <span className="signal shrink-0" aria-hidden />}
          <span className="min-w-0 truncate">{title}</span>
        </span>
        {sub && <span className="mt-0.5 block text-13 leading-5 text-pretty text-muted">{sub}</span>}
      </span>
      {/* With "Not now" at the right, the arrow would crowd it: the whole row still opens. */}
      {opens && !onDismiss && <ChevronRight size={16} strokeWidth={1.75} className="shrink-0 text-muted" />}
    </>
  )
  // The whole card opens it (a stretched link), while "Not now" stays its own button above it.
  const stretch = "flex min-w-0 flex-1 items-center gap-4 text-left after:absolute after:inset-0 after:rounded-20 after:content-['']"
  return (
    <section className={`card relative transition-colors ${opens ? 'hover:bg-page' : ''} ${className}`}>
      <div className={`flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:gap-6 ${onDismiss ? 'pr-14' : ''}`}>
        {to && opens ? (
          <Link to={to} className={stretch}>
            {main}
          </Link>
        ) : onClick && opens ? (
          <button type="button" onClick={onClick} className={stretch}>
            {main}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-4">{main}</div>
        )}
        {actions && <div className="flex flex-wrap gap-2 pl-14 md:shrink-0 md:pl-0">{actions}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          className={`icon-btn absolute right-3 z-10 h-9 w-9 after:-inset-1 md:right-4 ${actions ? 'top-3 md:top-1/2 md:-translate-y-1/2' : 'top-1/2 -translate-y-1/2'}`}
          aria-label={t('Not now')}
          onClick={onDismiss}
        >
          <X size={16} strokeWidth={1.75} />
        </button>
      )}
    </section>
  )
}

export function Chips<T extends string>({
  value,
  options,
  onChange,
  className = '',
}: {
  value: T
  options: { id: T; label: string; count?: number }[]
  onChange: (v: T) => void
  className?: string
}) {
  const row = useRef<HTMLDivElement>(null)
  useChange(value, (now, before) => slideChoice(row.current, options.findIndex((o) => o.id === before), options.findIndex((o) => o.id === now)))
  return (
    <div ref={row} role="tablist" className={`chips hide-scroll -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0 ${className}`}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={value === o.id} className="chip" data-active={value === o.id} onClick={() => onChange(o.id)}>
          {o.label}
          {o.count != null && o.count > 0 ? <span className="tnum opacity-55">{o.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

/**
 * The black pill slides from the chip it was on to the one tapped, and the words turn white as it passes over them. A
 * copy of the row in white on black lies over it for that third of a second and shows only through a chip-sized window.
 */
function slideChoice(row: HTMLElement | null, from: number, to: number) {
  const a = row?.children[from] as HTMLElement | undefined
  const b = row?.children[to] as HTMLElement | undefined
  if (!row || !a || !b || calm() || row.dataset.sliding != null) return
  const hole = (el: HTMLElement) => `inset(${el.offsetTop}px ${row.scrollWidth - el.offsetLeft - el.offsetWidth}px ${row.scrollHeight - el.offsetTop - el.offsetHeight}px ${el.offsetLeft}px round 999px)`
  const top = row.cloneNode(true) as HTMLElement
  top.removeAttribute('role')
  top.setAttribute('aria-hidden', 'true')
  top.inert = true
  top.className = 'chips-over'
  const css = getComputedStyle(row)
  top.style.cssText = `width:${row.scrollWidth}px;padding:${css.paddingTop} ${css.paddingRight} ${css.paddingBottom} ${css.paddingLeft}`
  const steps = [{ clipPath: hole(a) }, { clipPath: hole(b) }]
  row.dataset.sliding = ''
  row.appendChild(top)
  const run = play(top, steps, { duration: 340, easing: 'cubic-bezier(0.3, 0.9, 0.25, 1)', fill: 'both' })
  setTimeout(
    () => {
      // The chip under it is black at once, not by its own colour change.
      row.dataset.sliding = 'done'
      top.remove()
      void row.offsetWidth
      delete row.dataset.sliding
    },
    run ? 350 : 0,
  )
}

const DOT: Record<string, string> = { wait: 'bg-wait', act: 'bg-moto', ok: 'bg-ok', done: 'bg-faint', bad: 'bg-bad' }

/** Order status: a quiet dot and label. Only "check payment" asks for attention, in the signal colour. */
export function StatusPill({ status }: { status: OrderStatus }) {
  return <Pill s={STATUS_LABEL[status]} quiet={status === 'cancelled'} />
}

/** A booking's status, drawn like an order's: only a request waiting for the business asks for attention. */
export function BookingPill({ status }: { status: BookingStatus }) {
  return <Pill s={BOOKING_LABEL[status]} quiet={status === 'cancelled' || status === 'noshow'} />
}

/**
 * An invoice's or quote's state (src/lib/invoice.ts). What needs the business asks for attention, in the signal colour:
 * a payment SMS from the client to check (`check`), or an accepted quote waiting for its invoice.
 */
export function InvoicePill({ state, check = false }: { state: InvoiceState; check?: boolean }) {
  if (check) return <Pill s={{ label: 'Check payment', tone: 'act' }} quiet={false} />
  const s = STATE_LABEL[state]
  const tone = s.tone === 'hot' ? 'act' : s.tone === 'quiet' ? 'done' : s.tone
  return <Pill s={{ label: s.label, tone }} quiet={s.tone === 'quiet'} />
}

function Pill({ s, quiet }: { s: { label: string; tone: string }; quiet: boolean }) {
  const t = useT()
  if (s.tone === 'act') {
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-moto-soft px-2.5 text-12 font-medium whitespace-nowrap text-moto-ink">
        <span className="h-1.5 w-1.5 rounded-full bg-moto" />
        {t(s.label)}
      </span>
    )
  }
  return (
    <span className={`inline-flex items-center gap-1.5 text-13 whitespace-nowrap ${quiet ? 'text-muted' : 'text-ink-2'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT[s.tone]}`} />
      {t(s.label)}
    </span>
  )
}

/**
 * A stored photo. `size="thumb"` loads the 600px copy (thumbnails, lists); `sizes` lets the browser pick between the
 * 600px copy and the full 1200px photo by the width it will show (grids); neither loads the full photo.
 */
export function Img({
  k,
  alt,
  className = '',
  eager = false,
  priority = false,
  size = 'full',
  sizes,
}: {
  k: string | null | undefined
  alt: string
  className?: string
  eager?: boolean
  /** The page's main photo (what phones measure as "loaded"): fetched before anything else. */
  priority?: boolean
  size?: 'full' | 'thumb'
  sizes?: string
}) {
  if (!k) {
    return (
      <div className={`flex items-center justify-center bg-well text-faint ${className}`} role="img" aria-label={alt}>
        <ImageIcon size={20} strokeWidth={1.75} />
      </div>
    )
  }
  return (
    <img
      src={imgUrl(k, sizes ? 'thumb' : size)}
      srcSet={sizes ? `${imgUrl(k, 'thumb')} 600w, ${imgUrl(k)} 1200w` : undefined}
      sizes={sizes}
      alt={alt}
      loading={eager || priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      className={`bg-well object-cover ${className}`}
    />
  )
}

/** A shop's logo, or its initials on black when there is none (`onDark`: on white, for the dark card). */
export function ShopAvatar({ name, logo, className = 'h-10 w-10 text-14', onDark = false }: { name: string; logo: string | null | undefined; className?: string; onDark?: boolean }) {
  if (logo) return <Img k={logo} alt={name} className={`shrink-0 rounded-full ${className}`} eager />
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${onDark ? 'bg-white text-ink' : 'bg-ink text-white'} ${className}`}>
      {initials || 'S'}
    </span>
  )
}

/** Money with a quiet currency: "TSh" small, the figure large. */
/** short: from a million up, "TSh 10.99M" (the full figure in the title); for number cards too narrow for every digit. */
/** keep: remembered under this name from one screen to the next, so coming back it turns from what was last read. */
export function Money({ value, className = '', cur = 'text-[0.5em] text-current/55', short = false, keep }: { value: number; className?: string; cur?: string; short?: boolean; keep?: string }) {
  const full = Math.round(value).toLocaleString('en-US')
  const cut = short && Math.abs(value) >= 1e6
  const text = cut ? shortNumber(value) : full
  return (
    <span className={`tnum whitespace-nowrap ${className}`} title={cut ? `TSh ${full}` : undefined}>
      <span className={`mr-[0.25em] align-[0.12em] font-medium ${cur}`}>TSh</span>
      <Roll keep={keep}>{text}</Roll>
    </span>
  )
}

/**
 * A figure that turns to its new value like a till's wheels when it changes, never when it first shows (`roll` in
 * lib/motion.ts): `<Roll>{tzs(total)}</Roll>`, `<Roll>{count}</Roll>`. Money already does it. One text, no other markup.
 */
export function Roll({ children, className, keep }: { children: string | number; className?: string; keep?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const text = String(children)
  useKept(keep, text, (_, before, wait) => roll(ref.current, before, wait))
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}

/** 10,990,000 → 10.99M; 125,400,000 → 125.4M; 2,300,000,000 → 2.3B. Three or four figures, never rounded up a unit. */
export function shortNumber(value: number) {
  const [div, unit] = Math.abs(value) >= 1e9 ? [1e9, 'B'] : [1e6, 'M']
  const v = value / div
  const places = Math.abs(v) >= 100 ? 1 : 2
  const f = 10 ** places
  return `${(Math.trunc(v * f) / f).toLocaleString('en-US', { maximumFractionDigits: places })}${unit}`
}

/** Change against the period before. Up is ink, down is muted: no traffic lights on a seller's own numbers. */
export function Delta({ now, before, label }: { now: number; before: number; label: string }) {
  if (!before) return <span className="text-13 text-muted">{label}</span>
  const pct = Math.round(((now - before) / before) * 100)
  const up = pct >= 0
  return (
    <span className="text-13 text-muted">
      <span className={`tnum font-medium ${up ? 'text-ink' : 'text-ink-2'}`}>
        {up ? '↑' : '↓'} {Math.abs(pct)}%
      </span>{' '}
      {label}
    </span>
  )
}

type SheetView = { title?: string; children: ReactNode; tall: boolean; head?: ReactNode }

/**
 * `tall`: a fixed height whose content arranges its own scrolling (the AI assistant's chat: the messages scroll, the
 * box to type in stays at the bottom). `head`: something under the title row that stays put, like the title itself.
 * `from`: the round + it was opened with (the phone's capsule): it travels up and becomes the sheet's close, and goes
 * back when the sheet leaves.
 *
 * It comes up with weight and leaves the way it came. While it leaves it shows what it showed last (callers empty it as
 * they close it) and is out of reach: the page under it scrolls, takes taps and hears Escape at once, as if it were gone.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  tall = false,
  head,
  from,
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  tall?: boolean
  head?: ReactNode
  from?: HTMLElement | null
}) {
  // `n` gives each opening its own sheet, so one opened again while the last is still leaving starts afresh.
  const [at, setAt] = useState<{ is: 'open' | 'leaving' | 'gone'; n: number }>({ is: open ? 'open' : 'gone', n: 0 })
  if (open && at.is !== 'open') setAt({ is: 'open', n: at.n + 1 })
  if (!open && at.is === 'open') setAt({ is: calm() ? 'gone' : 'leaving', n: at.n })
  const last = useRef<SheetView | null>(null)
  if (open) last.current = { title, children, tall, head }
  useEffect(() => {
    if (!open) return
    if (!sheetsOpen++) document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      if (!--sheetsOpen) document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  if (at.is === 'gone' || !last.current) return null
  return <SheetFrame key={at.n} view={last.current} leaving={at.is === 'leaving'} onClose={onClose} onGone={() => setAt((x) => (x.n === at.n && x.is === 'leaving' ? { ...x, is: 'gone' } : x))} from={from} />
}

/** Sheets that hold the page still: a sheet opened from another may close after it. */
let sheetsOpen = 0

const onPhone = () => !matchMedia('(min-width: 48rem)').matches

function SheetFrame({ view, leaving, onClose, onGone, from }: { view: SheetView; leaving: boolean; onClose: () => void; onGone: () => void; from?: HTMLElement | null }) {
  const { title, children, tall, head } = view
  const frame = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLButtonElement>(null)
  const grip = useRef<HTMLDivElement>(null)
  const shut = useRef<HTMLButtonElement>(null)
  const plus = useRef<HTMLSpanElement>(null)
  // What the finger's handlers read: they are attached once.
  const now = useRef({ onClose, onGone, leaving, pull: 0, speed: 0 })
  now.current.onClose = onClose
  now.current.onGone = onGone
  now.current.leaving = leaving

  // The + of the capsule becomes the close of the sheet it opened.
  useLayoutEffect(() => {
    if (!from || !onPhone() || calm()) return
    // Measured in the frame it is first painted in: a row that shows itself only in the browser has made it taller by then.
    const id = requestAnimationFrame(() => {
      from.style.visibility = 'hidden'
      flyPlus(plus.current, shut.current, frame.current, from, true)
    })
    return () => {
      cancelAnimationFrame(id)
      from.style.visibility = ''
    }
  }, [from])

  useLayoutEffect(() => {
    const el = frame.current
    if (!leaving || !el) return
    const held = document.activeElement
    if (held instanceof HTMLElement && el.contains(held)) held.blur()
    const phone = onPhone()
    const y = new DOMMatrixReadOnly(getComputedStyle(el).transform).m42
    const far = el.offsetHeight + 24
    const dim = Number(getComputedStyle(shade.current!).opacity)
    // Let go in a flick, it leaves as fast as the finger went.
    const ms = phone ? Math.round(Math.min(250, Math.max(130, (far - y) / Math.max(now.current.speed, far / 250)))) : 150
    const ease = now.current.speed > 0.4 ? 'linear' : 'cubic-bezier(0.45, 0, 0.9, 0.6)'
    const gone = phone
      ? play(el, [{ transform: `translateY(${y}px)` }, { transform: `translateY(${far}px)` }], { duration: ms, easing: ease, fill: 'both' })
      : play(el, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(8px) scale(0.98)', opacity: 0 }], { duration: ms, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'both' })
    play(shade.current, [{ opacity: dim }, { opacity: 0 }], { duration: ms, easing: 'linear', fill: 'both' })
    const back = phone && from?.isConnected ? flyPlus(plus.current, shut.current, el, from, false) : 0
    const id = setTimeout(
      () => {
        now.current.onGone()
        if (back && from) play(from, [{ transform: 'scale(0.86)' }, { transform: 'none' }], SPRING.land)
      },
      gone ? Math.max(ms, back) + 10 : 0,
    )
    return () => clearTimeout(id)
  }, [leaving, from])

  // Phones: held by its top (the handle and the title), the sheet follows the finger down. Upwards, or with its
  // content scrolled, the finger scrolls as it always did.
  useEffect(() => {
    const top = grip.current
    const el = frame.current
    if (!top || !el) return
    let hold: 'no' | 'maybe' | 'yes' = 'no'
    let y0 = 0
    let x0 = 0
    let trail: [number, number][] = []
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1 || now.current.leaving || !onPhone() || (e.target as Element).closest('input, textarea, select')) return
      hold = 'maybe'
      y0 = e.touches[0].clientY
      x0 = e.touches[0].clientX
      trail = []
    }
    const move = (e: TouchEvent) => {
      if (hold === 'no') return
      const dy = e.touches[0].clientY - y0
      if (hold === 'maybe') {
        if (dy <= 0 || Math.abs(e.touches[0].clientX - x0) > dy || (panel.current?.scrollTop ?? 0) > 0 || !e.cancelable) {
          hold = 'no'
          return
        }
        hold = 'yes'
        for (const a of el.getAnimations()) a.cancel()
        el.dataset.held = ''
      }
      e.preventDefault()
      const y = dy > 0 ? dy : dy / 8
      now.current.pull = y
      trail = [...trail.slice(-5), [e.timeStamp, y]]
      el.style.transform = `translateY(${y}px)`
      shade.current!.style.opacity = String(1 - Math.min(1, Math.max(0, y) / el.offsetHeight) * 0.8)
    }
    const settle = () => {
      const y = now.current.pull
      now.current.pull = 0
      now.current.speed = 0
      el.style.transform = ''
      shade.current!.style.opacity = ''
      play(el, [{ transform: `translateY(${y}px)` }, { transform: 'none' }], y > 60 ? SPRING.land : SPRING.snap)
    }
    const end = (e: TouchEvent) => {
      if (hold !== 'yes') {
        hold = 'no'
        return
      }
      hold = 'no'
      delete el.dataset.held
      const y = now.current.pull
      const old = trail.find(([at]) => e.timeStamp - at < 90) ?? trail[trail.length - 1]
      const speed = old ? (y - old[1]) / Math.max(8, e.timeStamp - old[0]) : 0
      if (e.type === 'touchcancel' || (y < Math.min(el.offsetHeight * 0.35, 220) && !(speed > 0.45 && y > 16))) return settle()
      now.current.speed = speed
      now.current.onClose()
      // A sheet that isn't ready to close (saving) goes back up.
      setTimeout(() => !now.current.leaving && el.isConnected && settle(), 60)
    }
    top.addEventListener('touchstart', start, { passive: true })
    top.addEventListener('touchmove', move, { passive: false })
    top.addEventListener('touchend', end)
    top.addEventListener('touchcancel', end)
    return () => {
      top.removeEventListener('touchstart', start)
      top.removeEventListener('touchmove', move)
      top.removeEventListener('touchend', end)
      top.removeEventListener('touchcancel', end)
    }
  }, [])

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6 ${leaving ? 'pointer-events-none' : ''}`}
      inert={leaving}
      {...(leaving ? { 'aria-hidden': true } : { role: 'dialog', 'aria-modal': true, 'aria-label': title })}
    >
      <button ref={shade} type="button" aria-label="Close" className="sheet-shade absolute inset-0 bg-ink/40" onClick={onClose} />
      {/* Ink by itself: a sheet opened from inside a dark card would inherit its white text. */}
      <div ref={frame} className="sheet-frame relative w-full max-w-[520px] text-ink">
        <div
          ref={panel}
          className={`relative rounded-t-28 bg-card px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] md:rounded-28 md:p-6 ${
            tall ? 'flex h-[88dvh] flex-col overflow-hidden md:h-[min(720px,88dvh)]' : 'max-h-[92dvh] overflow-y-auto'
          }`}
        >
          <div ref={grip} className="-mx-5 -mt-3 shrink-0 px-5 pt-3 md:m-0 md:p-0">
            <div className="sheet-bar mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-raised md:hidden" />
            {title && (
              <div className={`flex items-center justify-between gap-3 ${head ? '' : 'mb-4'}`}>
                <h2 className="title text-20">{title}</h2>
                <button ref={shut} type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
          {head && <div className="mb-4 shrink-0">{head}</div>}
          {tall ? <div className="flex min-h-0 flex-1 flex-col">{children}</div> : children}
        </div>
      </div>
      {from && (
        <span ref={plus} aria-hidden className="pointer-events-none absolute top-0 left-0 hidden md:hidden">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink shadow-[var(--shadow-float)]">
            <Plus size={24} strokeWidth={2.25} />
          </span>
        </span>
      )}
    </div>
  )
}

/**
 * The capsule's white + on its way to the sheet's close, or back: across on one clock and up on another, so it goes in an
 * arc, turning an eighth so that + reads as ×. Returns how long it takes.
 */
function flyPlus(el: HTMLSpanElement | null, shut: HTMLElement | null, frame: HTMLElement | null, from: HTMLElement, out: boolean) {
  const disc = el?.firstElementChild as HTMLElement | null | undefined
  if (!el || !disc || !shut || !frame) return 0
  const a = from.getBoundingClientRect()
  const b = shut.getBoundingClientRect()
  const f = frame.getBoundingClientRect()
  // Where the close button is once the sheet stands (it may be on its way up or already pulled down).
  const rest = out ? innerHeight - f.height - f.top : 0
  const p = { x: a.left + a.width / 2 - 24, y: a.top + a.height / 2 - 24 }
  const q = { x: b.left + b.width / 2 - 24, y: b.top + b.height / 2 - 24 + rest }
  const [s, e] = out ? [p, q] : [q, p]
  const ms = out ? 440 : 300
  el.style.display = 'block'
  const o = { duration: ms, fill: 'both' as const }
  play(el, [{ transform: `translateX(${s.x}px)` }, { transform: `translateX(${e.x}px)` }], { ...o, easing: out ? 'cubic-bezier(0.62, 0, 0.3, 1)' : 'cubic-bezier(0.3, 0, 0.3, 1)' })
  play(
    disc,
    [
      { transform: `translateY(${s.y}px) scale(${out ? 1 : 0.834}) rotate(${out ? 0 : 45}deg)` },
      { transform: `translateY(${e.y}px) scale(${out ? 0.834 : 1}) rotate(${out ? 45 : 0}deg)` },
    ],
    { ...o, easing: out ? 'cubic-bezier(0.3, 0.2, 0.2, 1)' : 'cubic-bezier(0.5, 0, 0.6, 1)' },
  )
  // Unseen while the disc stands in for it; coming up, it is there again the moment the disc arrives.
  play(shut, [{ opacity: 0 }, { opacity: 0 }], { ...o, fill: out ? 'backwards' : 'both' })
  if (out)
    setTimeout(() => {
      el.style.display = ''
    }, ms)
  return ms
}

export function LangSwitch() {
  const lang = useLang()
  const router = useRouter()
  if (!SWAHILI_ENABLED) return null
  const next: Lang = lang === 'sw' ? 'en' : 'sw'
  return (
    <button
      type="button"
      className="icon-btn code text-12"
      aria-label={next === 'en' ? 'English' : 'Kiswahili'}
      onClick={async () => {
        await setLang({ data: { lang: next } })
        router.invalidate()
      }}
    >
      {next.toUpperCase()}
    </button>
  )
}

/** The language buyers see a shop in: two big chips, Kiswahili and English. */
export function ShopLangChoice({ value, onChange, hint }: { value: Lang; onChange: (lang: Lang) => void; hint: string }) {
  const t = useT()
  if (!SWAHILI_ENABLED) return null
  return (
    <FieldGroup label={t('Shop language')} hint={hint}>
      <div className="grid grid-cols-2 gap-2">
        {LANGUAGES.map(([id, name]) => (
          <button key={id} type="button" lang={id} className="chip h-12 justify-center text-15" aria-pressed={value === id} onClick={() => onChange(id)}>
            {name}
          </button>
        ))}
      </div>
    </FieldGroup>
  )
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-14 bg-bad/[0.06] px-4 py-3 text-14 text-bad">
      {children}
    </p>
  )
}

/** A field's label (DESIGN.md: the shared parts): 14 medium, an optional quiet note at the right. Field and FieldGroup
 *  use it; on its own it labels an input that sits in a row with a button (`htmlFor`). */
export function Label({ children, aside, htmlFor }: { children: ReactNode; aside?: ReactNode; htmlFor?: string }) {
  const body = (
    <>
      {children}
      {/* One line always: in Swahili "Si lazima" used to break in two beside a long label. */}
      {aside && <span className="shrink-0 text-13 font-normal whitespace-nowrap text-muted">{aside}</span>}
    </>
  )
  return htmlFor ? (
    <label htmlFor={htmlFor} className="label flex items-baseline justify-between gap-3">
      {body}
    </label>
  ) : (
    <span className="label flex items-baseline justify-between gap-3">{body}</span>
  )
}

/**
 * A labelled group (DESIGN.md: the shared parts): the same label, hint and spacing as Field, for what isn't a single
 * input: a row of chips, colours or photos (a role="group" named by the label), or an input with a button beside it
 * (`htmlFor` makes the label point at the input). Field stays for one input, since its label wraps the input.
 */
export function FieldGroup({
  label,
  children,
  hint,
  aside,
  htmlFor,
  radio = false,
  className = '',
  error,
  errorFirst = false,
}: {
  label: string
  children: ReactNode
  hint?: ReactNode
  aside?: ReactNode
  /** What is missing in this group, said under it in red. */
  error?: string
  /** A long group (thirteen chips): the error sits under the label, where the eye starts, not under the last chip. */
  errorFirst?: boolean
  htmlFor?: string
  /** One choice among several (role="radiogroup"); the buttons inside then carry role="radio" and aria-checked. */
  radio?: boolean
  className?: string
}) {
  return (
    <div className={`field ${className}`} data-invalid={error ? '' : undefined} {...(htmlFor ? {} : { role: radio ? 'radiogroup' : 'group', 'aria-label': label })}>
      <Label htmlFor={htmlFor} aside={aside}>
        {label}
      </Label>
      {errorFirst && error && (
        <small role="alert" className="-mt-1 mb-2.5 block text-13 leading-[18px] text-bad">
          {error}
        </small>
      )}
      {children}
      {!errorFirst && <FieldError>{error}</FieldError>}
      {hint && <small className="hint">{hint}</small>}
    </div>
  )
}

/**
 * A number with its label (DESIGN.md: the shared parts): the label at 13 muted, the figure in lining figures, then a
 * change or a note at 13. `size`: "lg" (20, 24 from md: number cards), "md" (20: small stats inside a card), "sm" (15:
 * a row of facts). `card` makes it its own card; `onClick` makes that card a choice (`on` when chosen, Analytics);
 * `badge` sits beside the figure (a change chip on /admin).
 */
export function Stat({
  label,
  value,
  foot,
  badge,
  size = 'lg',
  card = false,
  on,
  onClick,
  className = '',
}: {
  label: ReactNode
  value: ReactNode
  foot?: ReactNode
  badge?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  card?: boolean
  on?: boolean
  onClick?: () => void
  className?: string
}) {
  const figure = { sm: 'text-15', md: 'text-20 tracking-[-0.02em]', lg: 'text-20 tracking-[-0.02em] md:text-24' }[size]
  const body = (
    <>
      <span className={`block truncate text-muted ${size === 'sm' ? 'text-12' : 'text-13'}`}>{label}</span>
      <span className={`flex flex-wrap items-center gap-x-2.5 gap-y-1.5 ${size === 'sm' ? 'mt-0.5' : 'mt-1.5'}`}>
        <span className={`tnum min-w-0 truncate font-semibold whitespace-nowrap ${figure}`}>{value}</span>
        {badge}
      </span>
      {foot && <span className="mt-1.5 block text-13 leading-[18px] text-muted">{foot}</span>}
    </>
  )
  const frame = card ? 'card p-4 md:p-5' : ''
  if (onClick)
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={on}
        className={`${frame} min-w-0 text-left transition-shadow ${on ? 'shadow-[inset_0_0_0_1.5px_var(--color-ink)]' : 'hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)]'} ${className}`}
      >
        {body}
      </button>
    )
  return <div className={`${frame} min-w-0 ${className}`}>{body}</div>
}

/**
 * A titled card (DESIGN.md: the shared parts): a white card padded 20 (24 from md), its CardHead, then the content.
 * Without a title it is just the padded card. Admin, Analytics, the product form and collections all use this one.
 */
export function Card({ title, sub, right, children, className = '' }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-5 md:p-6 ${className}`}>
      {title && <CardHead title={title} sub={sub} right={right} className="mb-4" />}
      {children}
    </section>
  )
}

/** Nothing to show yet, quietly (DESIGN.md: the shared parts): a soft box with one line. Empty is the larger version. */
export function Nothing({ children }: { children: ReactNode }) {
  return <p className="rounded-14 bg-page px-4 py-6 text-center text-14 text-muted">{children}</p>
}

export function Field({
  label,
  children,
  hint,
  aside,
  error,
}: {
  label: string
  children: ReactNode
  hint?: ReactNode
  aside?: ReactNode
  /** What is missing or wrong in this box: said under it in red, with the box outlined (see `showFirstError`). */
  error?: string
}) {
  return (
    <label className="field" data-invalid={error ? '' : undefined}>
      <Label aside={aside}>{label}</Label>
      {children}
      <FieldError>{error}</FieldError>
      {hint && <small className="hint">{hint}</small>}
    </label>
  )
}

/** A field's own error, under its box: a form says what is missing where it is missing, every box at once. */
function FieldError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <small role="alert" className="hint text-bad">
      {children}
    </small>
  )
}

/** After a form marked its boxes (`error` on Field and FieldGroup): bring the first one into view. */
export function showFirstError() {
  requestAnimationFrame(() => document.querySelector('[data-invalid]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}

/** A yes/no setting as a full row. */
export function Switch({
  label,
  sub,
  checked,
  onChange,
  disabled = false,
}: {
  label: string
  sub?: string
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  // The knob gives as it is pushed across: longer on the way, squashed against the far end, then round again.
  const knob = useRef<HTMLSpanElement>(null)
  useChange(checked, (on) =>
    play(
      knob.current,
      [
        { transform: 'scale(1)', easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
        { transform: 'scale(1.42, 0.86)', offset: 0.3, easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
        { transform: `translateX(${on ? 1.5 : -1.5}px) scale(0.86, 1.08)`, offset: 0.62, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
        { transform: 'scale(1)' },
      ],
      { duration: 340, easing: 'linear' },
    ),
  )
  return (
    <label className={`switch flex items-center justify-between gap-4 py-1 ${disabled ? 'cursor-default' : 'cursor-pointer'}`}>
      <span className="min-w-0">
        <span className={`block text-15 font-medium ${disabled ? 'text-muted' : ''}`}>{label}</span>
        {sub && <span className="mt-0.5 block text-13 text-muted">{sub}</span>}
      </span>
      <span className={`relative inline-flex shrink-0 ${disabled ? 'opacity-50' : ''}`}>
        <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-raised transition-colors duration-200 peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink" />
        <span className="absolute top-1 left-1 h-5 w-5 transition-transform duration-[240ms] ease-[cubic-bezier(0.3,0.9,0.3,1)] peer-checked:translate-x-5">
          <span ref={knob} className="block h-full w-full rounded-full bg-white shadow-[0_1px_2px_rgb(10_10_10/0.2)]" />
        </span>
      </span>
    </label>
  )
}

/** Nothing here yet: says what will appear and how to get it. */
export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  // After a move inside the app (a filter, another page) the icon drops into its circle, once.
  const [drops] = useState(() => navigated)
  return (
    <div className="flex flex-col items-center rounded-20 border border-dashed border-line-strong px-6 py-12 text-center">
      {icon && <span className={`${drops ? 'empty-in ' : ''}mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-well text-ink-2`}>{icon}</span>}
      <p className="text-15 font-medium">{title}</p>
      {body && <p className="mt-1.5 max-w-[34ch] text-14 leading-relaxed text-muted">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

/** Touch a chart and slide sideways to read each bar; vertical swipes still scroll the page. */
export function scrubIndex(e: { clientX: number; currentTarget: HTMLElement }, count: number) {
  const r = e.currentTarget.getBoundingClientRect()
  return Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * count)))
}

/** Short confirmation at the bottom of the screen: it is tossed up, stays a moment and drops away again. */
export function Toast({ show, children }: { show: boolean; children: ReactNode }) {
  const [at, setAt] = useState<{ is: 'up' | 'leaving' | 'gone'; n: number }>({ is: show ? 'up' : 'gone', n: 0 })
  if (show && at.is !== 'up') setAt({ is: 'up', n: at.n + 1 })
  if (!show && at.is === 'up') setAt({ is: calm() ? 'gone' : 'leaving', n: at.n })
  // Callers empty the message as they hide it: it leaves with the words it had.
  const last = useRef<ReactNode>(null)
  if (show) last.current = children
  const leaving = at.is === 'leaving'
  useEffect(() => {
    if (!leaving) return
    const id = setTimeout(() => setAt((x) => (x.is === 'leaving' ? { ...x, is: 'gone' } : x)), 190)
    return () => clearTimeout(id)
  }, [leaving])
  if (at.is === 'gone') return null
  return (
    <div
      key={at.n}
      role={leaving ? undefined : 'status'}
      aria-hidden={leaving || undefined}
      className={`toast ${leaving ? 'toast-out pointer-events-none' : ''} fixed inset-x-0 bottom-28 z-50 mx-auto flex w-fit items-center gap-2 rounded-full bg-ink px-5 py-3 text-14 text-white shadow-[var(--shadow-float)] md:bottom-10`}
    >
      {last.current}
    </div>
  )
}

export function TextLink({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`font-medium text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-ink ${className}`}>
      {children}
    </Link>
  )
}

/** Shopi wordmark with its orange dot on the i. Geometry: design/brand/glyphs.py (Mona Sans ExtraBold, 120% width).
 *  Regenerate with `python3 glyphs.py --tsx`, do not hand-edit. The box runs from the top of the dot to the bottom
 *  of the p, so the ascenders are 78% of the height: a 22px wordmark has 17px ascenders and a 13px x-height. */
/** `box`: x, y, width and height when the wordmark sits inside another SVG (the middle of a shop's QR code). */
export function Wordmark({
  className = 'h-[26px] w-auto',
  title = 'Shopi',
  dot = '#FF4F17',
  box,
}: {
  className?: string
  title?: string
  dot?: string
  box?: { x: number; y: number; width: number; height: number }
}) {
  return (
    <svg viewBox="0 -4.88 405.76 127.78" className={className} fill="currentColor" role="img" aria-label={title} {...box}>
      <path transform="translate(0 0)" d="M40.88 101.37Q31.28 101.37 23.8 99.66Q16.32 97.94 11.25 94.72Q6.17 91.5 3.36 86.83Q0.55 82.17 0 76.41H26.2Q26.47 79.42 28.26 81.48Q30.04 83.54 33.47 84.57Q36.9 85.6 41.7 85.6Q48.29 85.6 51.78 83.88Q55.28 82.17 55.28 78.88Q55.28 76.13 53.84 74.83Q52.4 73.53 49.04 72.91Q45.68 72.29 39.51 71.74Q25.93 70.37 17.9 67.97Q9.88 65.57 6.17 61.11Q2.47 56.65 2.47 49.11Q2.47 41.7 7.06 36.21Q11.66 30.73 20.3 27.64Q28.94 24.55 41.29 24.55Q52.13 24.55 60.29 27.3Q68.45 30.04 73.39 35.39Q78.33 40.74 79.15 48.42H53.91Q53.5 45.68 51.85 43.9Q50.21 42.11 47.53 41.22Q44.86 40.33 41.15 40.33Q35.39 40.33 31.89 41.91Q28.4 43.48 28.4 46.91Q28.4 49.25 30.04 50.55Q31.69 51.85 35.39 52.47Q39.09 53.09 45.13 53.64Q58.71 54.73 66.67 57.2Q74.62 59.67 78.05 64.33Q81.48 69 81.48 77.09Q81.48 84.5 77.09 89.92Q72.7 95.34 63.79 98.35Q54.87 101.37 40.88 101.37Z" />
      <path transform="translate(89.48 0)" d="M0 100V0H26.75V37.86H27.98Q31.41 31.69 38.55 28.12Q45.68 24.55 54.05 24.55Q61.32 24.55 67.15 26.34Q72.98 28.12 77.23 32.17Q81.48 36.21 83.81 42.87Q86.15 49.52 86.15 59.26V100H59.4V64.06Q59.4 58.02 58.09 53.7Q56.79 49.38 53.57 47.05Q50.34 44.72 44.58 44.72Q39.09 44.72 35.05 47.12Q31 49.52 28.88 53.64Q26.75 57.75 26.75 63.1V100Z" />
      <path transform="translate(182.13 0)" d="M45.27 101.37Q35.12 101.37 26.82 98.83Q18.52 96.3 12.48 91.36Q6.45 86.42 3.22 79.29Q0 72.15 0 62.96Q0 50.75 5.69 42.18Q11.39 33.61 21.54 29.08Q31.69 24.55 45.27 24.55Q55.42 24.55 63.79 27.09Q72.15 29.63 78.12 34.57Q84.09 39.51 87.31 46.64Q90.53 53.77 90.53 62.96Q90.53 75.03 84.91 83.68Q79.29 92.32 69.2 96.84Q59.12 101.37 45.27 101.37ZM45.27 81.07Q51.3 81.07 55.49 78.88Q59.67 76.68 61.8 72.57Q63.92 68.45 63.92 62.96Q63.92 58.71 62.69 55.35Q61.45 51.99 59.12 49.66Q56.79 47.33 53.29 46.02Q49.79 44.72 45.27 44.72Q39.37 44.72 35.19 46.98Q31 49.25 28.88 53.29Q26.75 57.34 26.75 62.96Q26.75 67.22 27.98 70.51Q29.22 73.8 31.55 76.13Q33.88 78.46 37.31 79.77Q40.74 81.07 45.27 81.07Z" />
      <path transform="translate(280.66 0)" d="M0 122.91V25.93H25.24L26.2 36.63H27.02Q30.32 31.41 36.9 28.12Q43.48 24.83 53.77 24.83Q61.87 24.83 68.45 27.43Q75.03 30.04 79.84 35.05Q84.64 40.05 87.24 47.12Q89.85 54.18 89.85 63.1Q89.85 74.76 85.32 83.33Q80.8 91.91 72.63 96.64Q64.47 101.37 53.5 101.37Q47.87 101.37 42.8 99.93Q37.72 98.49 33.88 95.82Q30.04 93.14 27.71 89.3H26.75V122.91ZM45.4 81.34Q50.75 81.34 54.66 79.22Q58.57 77.09 60.84 72.98Q63.1 68.86 63.1 63.1Q63.1 57.2 60.91 53.16Q58.71 49.11 54.73 46.98Q50.75 44.86 45.4 44.86Q39.51 44.86 35.32 47.05Q31.14 49.25 28.94 53.02Q26.75 56.79 26.75 61.73V64.2Q26.75 69 28.94 72.91Q31.14 76.82 35.32 79.08Q39.51 81.34 45.4 81.34Z" />
      <path transform="translate(379.01 0)" d="M0 100V25.93H26.75V100Z" />
      <circle cx="392.38" cy="8.5" r="13.38" fill={dot} />
    </svg>
  )
}

/** One line of what Shopi read from a payment SMS: a check, a warning or a question mark (orders and invoices). */
export function CheckRow({ state, children }: { state: 'ok' | 'bad' | 'unknown'; children: ReactNode }) {
  const Icon = state === 'ok' ? CircleCheck : state === 'bad' ? TriangleAlert : CircleHelp
  const color = state === 'ok' ? 'text-ok' : state === 'bad' ? 'text-bad' : 'text-faint'
  return (
    <li className="flex items-start gap-2.5">
      <Icon size={18} strokeWidth={1.75} className={`mt-px shrink-0 ${color}`} />
      <span className="min-w-0">{children}</span>
    </li>
  )
}

/** A value to copy, with its label: a Lipa Namba, an amount (the order page and the invoice page). */
export function CopyRow({ label, value, onCopy, copied, big = false }: { label: string; value: string; onCopy?: () => void; copied?: boolean; big?: boolean }) {
  const t = useT()
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div className="min-w-0">
        <p className="text-13 text-muted">{label}</p>
        <p className={`relative mt-1 truncate font-mono font-medium ${big ? 'text-24 tracking-[0.04em]' : 'text-17'}`}>
          {value}
          <Picked on={!!copied}>{value}</Picked>
        </p>
      </div>
      {onCopy && (
        <button type="button" className={`btn btn-sm shrink-0 ${copied ? '' : 'btn-ghost'}`} onClick={onCopy}>
          {copied ? <Check size={16} strokeWidth={2.25} /> : <Copy size={16} strokeWidth={1.75} />}
          {copied ? t('Copied') : t('Copy')}
        </button>
      )}
    </div>
  )
}

/**
 * What was copied shows it itself: the words are marked from left to right, as a finger or a mouse would, held a moment
 * and let go. Put it inside the (positioned) element that holds the same words. `light`: on a dark card.
 */
export function Picked({ on, children, light = false }: { on: boolean; children: ReactNode; light?: boolean }) {
  if (!on) return null
  return (
    <span aria-hidden className={`picked ${light ? 'bg-white text-ink' : 'bg-ink text-white'}`}>
      {children}
    </span>
  )
}
