/* design-check: off. Coded pictures of phones and cards at their own small scale (DESIGN.md). */
import { Banknote, BatteryFull, Check, CircleCheck, Info, MapPin, Phone as PhoneIcon, Search, Share2, ShoppingBag, Signal, Smartphone, Store, Truck, Wifi } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { InstagramIcon, WhatsAppMark } from '#/components/brand-icons'
import { useT } from '#/lib/i18n'
import { SPRING, calm, play, useStage } from '#/lib/motion'

/*
 * Product previews for the landing and sign-in pages, built in code with the app's own parts.
 * One story runs through all of them: Zee's Store in Sinza sells Gauni la Jua (TSh 60,000, size M)
 * to Lulu Mbwambo in Mikocheni, TSh 60,000 (delivery is agreed on WhatsApp), paid with transaction QK48ZX91.
 * Photos: Unsplash (free licence), credited in README.md. Labels go through t(), so the Swahili landing shows Swahili;
 * what a seller or buyer typed (product names, the bio, the rider's note) stays as they wrote it.
 */
const L = '/images/landing'
const DEMO_PRODUCTS = [
  { img: `${L}/jua.webp`, name: 'Gauni la Jua', price: 60_000, size: 'M', buyer: 'Lulu Mbwambo', at: 'Mikocheni · karibu na Shoppers Plaza', code: '#HAN8RG', txn: 'QK48ZX91' },
  { img: `${L}/bahari.webp`, name: 'Kaftani ya Bahari', price: 95_000, off: '−14%', size: 'Free size', buyer: 'Rehema Mushi', at: 'Masaki · ghorofa ya tatu, mlango 12', code: '#T4KM7W', txn: 'QK51RB07' },
  { img: `${L}/zumaridi.webp`, name: 'Gauni la Zumaridi', price: 65_000, off: '−13%', size: 'L', buyer: 'Neema Kileo', at: 'Sinza · karibu na kituo cha daladala', code: '#W9PX2C', txn: 'QK53TM18' },
  { img: `${L}/moto.webp`, name: 'Gauni la Moto', price: 55_000, size: 'S', buyer: 'Fatma Ali', at: 'Kariakoo · mbele ya duka la dawa', code: '#E6JN5H', txn: 'QK56HD42' },
]

export function Phone({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-[54px] bg-[#0b0b0b] p-[11px] shadow-[0_50px_90px_-30px_rgb(10_10_10/0.5),0_0_0_1px_rgb(10_10_10/0.9),inset_0_0_0_1.5px_rgb(255_255_255/0.12)] ${className}`}
    >
      <div className="relative h-full overflow-hidden rounded-[43px] bg-card text-ink">
        <div className="absolute top-3 left-1/2 z-30 h-[27px] w-[96px] -translate-x-1/2 rounded-full bg-[#0b0b0b]" />
        <div className="absolute inset-x-0 top-0 z-20 flex h-12 items-center justify-between px-7 pt-1 text-[13px] font-semibold">
          <span>16:12</span>
          <span className="flex items-center gap-1">
            <Signal size={14} strokeWidth={2.4} />
            <Wifi size={14} strokeWidth={2.4} />
            <BatteryFull size={18} strokeWidth={1.8} />
          </span>
        </div>
        {children}
      </div>
    </div>
  )
}

type Order = { id: number; items: number[]; total: number }

const money = (n: number) => n.toLocaleString('en-US')
const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, calm() ? 0 : ms))

/** Which stories have told themselves since the page was opened: once is enough, a visitor can still tap Buy. */
const told = new Set<number>()

/**
 * Zee's Store on a phone, and what one tap on Buy does (24 Dec 2026). The photo is tossed into a bag that hangs from the
 * top bar; the bag swings and goes back up, and the bar counts it. Checkout comes up with its slip; Place order sends
 * the slip out of the phone, where it lands as the seller's "New order", and the orange dot jumps from the bag onto it.
 * On the landing page the payment slip then tears off and the next one prints.
 *
 * The server draws the shop with the last order already there. Once the page has settled a buyer's finger does it all
 * one time; after that the shop waits, and a visitor who taps Buy gets the same. A tap during the finger's turn takes over.
 * `order` and `slip` place the two cards, `phone` the phone; `foot` keeps checkout clear of a phone cut off at the bottom.
 */
export function ShopStory({ phone, order, slip, foot = 16 }: { phone: string; order: string; slip?: string; foot?: number }) {
  const root = useRef<HTMLDivElement>(null)
  const [bag, setBag] = useState<number[]>([])
  const [sheet, setSheet] = useState({ open: false, sent: false, gone: false, items: [1] })
  const [orders, setOrders] = useState<Order[]>([{ id: 0, items: [0], total: 60_000 }])
  // The bag, checkout and the finger can't be seen yet, so the first page is drawn without them.
  const [props, setProps] = useState(false)
  useEffect(() => setProps(true), [])
  const now = useRef({ busy: false, auto: true, bag, from: null as DOMRect | null, dot: null as DOMRect | null })
  const find = (what: string) => root.current?.querySelector<HTMLElement>(what) ?? null

  const buy = async (i: number) => {
    const n = now.current
    if (n.busy) return
    n.busy = true
    setSheet((s) => ({ ...s, open: false }))
    if (root.current) toss(root.current, i)
    await pause(1240)
    n.bag = [...n.bag, i]
    setBag(n.bag)
    await pause(320)
    setSheet({ open: true, sent: false, gone: false, items: n.bag })
    n.busy = false
  }

  const place = async () => {
    const n = now.current
    if (n.busy || !n.bag.length) return
    n.busy = true
    setSheet((s) => ({ ...s, sent: true }))
    await pause(300)
    n.from = find('[data-story-slip]')?.getBoundingClientRect() ?? null
    n.dot = find('[data-story-count]')?.getBoundingClientRect() ?? null
    const items = n.bag
    n.bag = []
    setOrders((o) => [...o.slice(-2), { id: o[o.length - 1].id + 1, items, total: items.reduce((sum, i) => sum + DEMO_PRODUCTS[i].price, 0) }])
    setSheet((s) => ({ ...s, gone: true }))
    setBag([])
    await pause(200)
    setSheet((s) => ({ ...s, open: false }))
    await pause(700)
    n.busy = false
  }

  // The new order leaves the phone from where its slip was.
  const last = orders[orders.length - 1].id
  useLayoutEffect(() => {
    const cards = root.current?.querySelectorAll<HTMLElement>(`[data-order="${last}"]`) ?? []
    const card = Array.from(cards).find((c) => c.offsetParent)
    if (last && card) deliver(card, find('[data-story-dot]'), root.current!, now.current.from, now.current.dot)
  }, [last])

  // Once, when the page has loaded and the phone has been in view for a moment.
  useEffect(() => {
    const el = root.current
    if (!el || calm() || told.has(foot)) return
    let timer = 0
    let gone = false
    const go = async () => {
      const mine = () => !gone && now.current.auto && !now.current.busy
      if (document.hidden || !mine()) return
      io.disconnect()
      told.add(foot)
      await finger(el, find('[data-story-buy="1"]'))
      if (!mine()) return
      await buy(1)
      await pause(1150)
      if (!mine()) return
      await finger(el, find('[data-story-place]'))
      if (mine()) place()
    }
    const io = new IntersectionObserver(
      ([e]) => {
        clearTimeout(timer)
        if (e.isIntersecting) timer = window.setTimeout(go, 1000)
      },
      { threshold: 0.6 },
    )
    const start = () => io.observe(find('[data-story-screen]')!)
    if (document.readyState === 'complete') start()
    else addEventListener('load', start, { once: true })
    return () => {
      gone = true
      clearTimeout(timer)
      io.disconnect()
      removeEventListener('load', start)
    }
  }, [foot])

  return (
    <div
      ref={root}
      className="absolute inset-0"
      onPointerDownCapture={() => {
        now.current.auto = false
        find('[data-story-finger]')?.getAnimations().forEach((a) => a.cancel())
      }}
    >
      <Phone className={phone}>
        <MiniStore count={bag.length} onBuy={buy} onBag={() => bag.length && setSheet((s) => ({ ...s, open: true }))}>
          {props && (
            <>
              <span data-story-fly className="absolute z-[8] overflow-hidden rounded-[12px] opacity-0">
                <img alt="" className="h-full w-full object-cover" />
              </span>
              <span data-story-bag aria-hidden className="story-bag absolute top-[91px] right-[14px] z-[5] h-[140px] w-[120px]">
                <svg viewBox="0 0 120 140" className="h-full w-full origin-top overflow-visible">
                  <path d="M60 -40V38" className="stroke-ink" strokeWidth={2} />
                  {/* The bag of the app icon (design/brand/glyphs.py), in ink. */}
                  <g transform="translate(-25 -8.2) scale(1.7)">
                    <path d="M28 38H72a3 3 0 0 1 3 2.6l4 33.4a10 10 0 0 1-10 12H31a10 10 0 0 1-10-12L25 40.6a3 3 0 0 1 3-2.6z" className="fill-ink" />
                    <path d="M40 41V36a10 10 0 0 1 20 0V41" fill="none" className="stroke-ink" strokeWidth={5.5} strokeLinecap="round" />
                    <circle cx={50} cy={63} r={7.5} className="fill-moto" />
                  </g>
                </svg>
              </span>
              <Checkout {...sheet} foot={foot} onClose={() => setSheet((s) => ({ ...s, open: false }))} onPlace={place} />
            </>
          )}
        </MiniStore>
      </Phone>
      {/* The seller's side. Phones: one row that lands over the phone's top edge, like a notification. */}
      <div className="absolute inset-x-0 -top-7 z-10 sm:hidden">
        {orders.map((o) => o.id > 0 && <NewOrderRow key={o.id} order={o} className="absolute inset-x-0 top-0" />)}
      </div>
      <div className={`hidden sm:block ${order}`}>
        {orders.map((o, i) => (
          <NewOrderCard key={o.id} order={o} className={`story-card ${i ? 'absolute inset-0' : ''}`} under={orders.length - 1 - i} />
        ))}
      </div>
      {slip && (
        <div className={`hidden sm:block ${slip}`}>
          {orders.slice(-2).map((o) => (
            <Printed key={o.id} order={o} torn={o.id < last} />
          ))}
        </div>
      )}
      {props && (
        <>
          <span data-story-dot aria-hidden className="pointer-events-none absolute top-0 left-0 z-20 h-6 w-6 rounded-full bg-moto opacity-0" />
          <span data-story-finger aria-hidden className="pointer-events-none absolute top-0 left-0 z-20 h-11 w-11 rounded-full bg-ink/20 opacity-0 shadow-[0_0_0_2px_rgb(255_255_255/0.85),0_6px_16px_rgb(10_10_10/0.25)]" />
        </>
      )}
    </div>
  )
}

/** The photo of product `i` goes from its card, over the rim and into the bag that has come down for it. */
function toss(root: HTMLElement, i: number) {
  const get = (what: string) => root.querySelector<HTMLElement>(what)!
  const photo = get(`[data-story-photo="${i}"]`)
  const fly = get('[data-story-fly]')
  const bag = get('[data-story-bag]')
  const a = photo.getBoundingClientRect()
  const s = get('[data-story-screen]').getBoundingClientRect()
  const left = a.left - s.left
  const top = a.top - s.top
  const x = bag.offsetLeft + bag.offsetWidth / 2 - left - a.width / 2
  const y = bag.offsetTop - top - a.height / 2
  const k = 46 / a.width
  const img = fly.firstChild as HTMLImageElement
  img.src = (photo.firstChild as HTMLImageElement).currentSrc
  fly.style.cssText = `left:${left}px;top:${top}px;width:${a.width}px;height:${a.height}px`
  // Up and to the left of the bag, turning, then down behind its front: two axes, so the path is a throw.
  play(fly, [{ opacity: 1 }, { opacity: 1 }], { duration: 640, easing: 'linear' })
  play(fly, [{ zIndex: 8 }, { zIndex: 8, offset: 0.6 }, { zIndex: 3, offset: 0.6 }, { zIndex: 3 }], { duration: 640, easing: 'linear' })
  play(
    fly,
    [
      { transform: 'none', easing: 'cubic-bezier(0.3, 0, 0.4, 1)' },
      { transform: 'translateY(6px) scale(0.97)', offset: 0.12, easing: 'cubic-bezier(0.25, 0.5, 0.45, 1)' },
      { transform: `translate(${x - 30}px, ${y + 24}px) rotate(-16deg) scale(${k})`, offset: 0.6, easing: 'cubic-bezier(0.5, 0.05, 0.85, 0.6)' },
      { transform: `translate(${x}px, ${y + 100}px) rotate(5deg) scale(${k})` },
    ],
    { duration: 640, easing: 'linear' },
  )
  play(photo, [{ transform: 'scale(0.95)' }, { transform: 'none' }], { delay: 80, ...SPRING.land })
  const swing = 'cubic-bezier(0.37, 0, 0.63, 1)'
  play(
    bag,
    [
      { transform: 'translateY(-115%)', easing: 'cubic-bezier(0.3, 0.1, 0.4, 1)' },
      { transform: 'translateY(8px)', offset: 0.2, easing: swing },
      { transform: 'translateY(-3px)', offset: 0.29, easing: swing },
      { transform: 'none', offset: 0.36 },
      { transform: 'none', offset: 0.47, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
      { transform: 'translateY(11px)', offset: 0.53, easing: swing },
      { transform: 'translateY(-4px)', offset: 0.62, easing: swing },
      { transform: 'none', offset: 0.7 },
      { transform: 'none', offset: 0.82, easing: 'cubic-bezier(0.3, 0, 0.6, 1)' },
      { transform: 'translateY(7px)', offset: 0.87, easing: 'cubic-bezier(0.6, 0, 0.9, 0.6)' },
      { transform: 'translateY(-115%)' },
    ],
    { duration: 1300, easing: 'linear' },
  )
  play(
    bag.firstElementChild,
    [
      { transform: 'rotate(5deg)', easing: swing },
      { transform: 'rotate(-2deg)', offset: 0.28, easing: swing },
      { transform: 'none', offset: 0.47, easing: 'cubic-bezier(0.2, 0.7, 0.5, 1)' },
      { transform: 'rotate(-13deg)', offset: 0.58, easing: swing },
      { transform: 'rotate(9deg)', offset: 0.73, easing: swing },
      { transform: 'rotate(-5deg)', offset: 0.88, easing: swing },
      { transform: 'none' },
    ],
    { duration: 1300, easing: 'linear' },
  )
}

/** The order travels from the checkout slip to its place and lands with weight; the dot jumps from the bag onto it. */
function deliver(card: HTMLElement, dot: HTMLElement | null, root: HTMLElement, from: DOMRect | null, count: DOMRect | null) {
  const to = card.getBoundingClientRect()
  const mark = card.querySelector('.signal')?.getBoundingClientRect()
  if (!from) return
  const x = from.left + from.width / 2 - to.left - to.width / 2
  const y = from.top + from.height / 2 - to.top - to.height / 2
  const k = from.width / to.width
  play(
    card,
    [
      { transform: `translate(${x}px, ${y}px) scale(${k})`, easing: 'cubic-bezier(0.35, 0, 0.6, 0.9)' },
      { transform: `translate(${x * 0.45}px, ${y * 0.5 - 46}px) rotate(${x < 0 ? -4 : 4}deg) scale(${(k + 1.1) / 2})`, offset: 0.42, easing: 'cubic-bezier(0.3, 0.1, 0.75, 0.7)' },
      { transform: 'none', offset: 0.7, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
      { transform: 'translateY(6px) rotate(0.8deg) scale(0.985)', offset: 0.79, easing: 'cubic-bezier(0.37, 0, 0.63, 1)' },
      { transform: 'translateY(-2px) scale(1.004)', offset: 0.9, easing: 'cubic-bezier(0.37, 0, 0.63, 1)' },
      { transform: 'none' },
    ],
    { duration: 860, easing: 'linear' },
  )
  if (!dot || !mark || !count) return
  const r = root.getBoundingClientRect()
  const p = [count.left + count.width / 2 - r.left - 12, count.top + count.height / 2 - r.top - 12]
  const q = [mark.left + mark.width / 2 - r.left - 12, mark.top + mark.height / 2 - r.top - 12]
  const up = 44 + Math.abs(q[0] - p[0]) * 0.16
  const path = Array.from({ length: 13 }, (_, i) => {
    const u = i / 12
    return { opacity: 1, transform: `translate(${p[0] + (q[0] - p[0]) * u}px, ${p[1] + (q[1] - p[1]) * u - up * 4 * u * (1 - u)}px) scale(${1 - 0.667 * u})` }
  })
  play(dot, path, { duration: 520, delay: 380, easing: 'linear', fill: 'none' })
}

/** A buyer's finger: it comes to `el`, presses, and lets go. Resolves as it presses. */
async function finger(root: HTMLElement, el: HTMLElement | null) {
  const tip = root.querySelector('[data-story-finger]')
  if (!el || !tip) return
  const r = root.getBoundingClientRect()
  const b = el.getBoundingClientRect()
  const x = b.left + b.width / 2 - r.left - 22
  const y = b.top + b.height / 2 - r.top - 22
  play(
    tip,
    [
      { transform: `translate(${x + 40}px, ${y + 84}px)`, opacity: 0, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
      { opacity: 1, offset: 0.25 },
      { transform: `translate(${x}px, ${y}px)`, opacity: 1, offset: 0.62, easing: 'ease-in' },
      { transform: `translate(${x}px, ${y}px) scale(0.72)`, opacity: 1, offset: 0.72, easing: 'ease-out' },
      { transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1, offset: 0.84 },
      { transform: `translate(${x + 6}px, ${y + 14}px)`, opacity: 0 },
    ],
    { duration: 980, easing: 'linear' },
  )
  play(el, [{ transform: 'none' }, { transform: 'scale(0.9)', offset: 0.4 }, { transform: 'none' }], { duration: 260, delay: 600, easing: 'ease-out' })
  await pause(710)
}

/** The buyer's checkout, up from the phone's edge: the slip with the total, and Place order. */
function Checkout({ open, sent, gone, items, foot, onClose, onPlace }: { open: boolean; sent: boolean; gone: boolean; items: number[]; foot: number; onClose: () => void; onPlace: () => void }) {
  const t = useT()
  return (
    <>
      <span aria-hidden className={`absolute inset-0 z-[21] bg-ink/40 transition-opacity duration-300 ${open ? '' : 'pointer-events-none opacity-0'}`} onClick={onClose} />
      <div data-story-open={open} inert={!open} className="story-sheet absolute inset-x-0 bottom-0 z-[22] rounded-t-[24px] bg-card px-4 pt-4" style={{ paddingBottom: foot }}>
        <p className="title text-[17px]">{t('Checkout')}</p>
        <div data-story-slip className={`receipt mt-3 px-3 pt-3 pb-3 [--receipt-bg:var(--color-page)] ${gone ? 'opacity-0' : ''}`}>
          {items.slice(-2).map((i, n) => {
            const p = DEMO_PRODUCTS[i]
            return (
              <div key={n} className="mt-2 flex items-center gap-2.5 first:mt-0">
                <img src={p.img} alt="" loading="lazy" className="h-[46px] w-[37px] shrink-0 rounded-[7px] object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium">{p.name}</span>
                  <span className="block text-[11px] text-muted">{p.size === 'Free size' ? p.size : t('Size {value}', { value: p.size })}</span>
                </span>
                <span className="font-mono text-[12px]">{money(p.price)}</span>
              </div>
            )
          })}
          <p className="receipt-rule mt-3 flex items-baseline justify-between pt-2.5 text-[12.5px]">
            <span className="text-ink-2">{t('Total')}</span>
            <span className="font-mono text-[14px] font-medium">TSh {money(items.reduce((sum, i) => sum + DEMO_PRODUCTS[i].price, 0))}</span>
          </p>
        </div>
        <button type="button" data-story-place className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-ink text-[14px] font-medium text-white transition-transform duration-100 active:scale-[0.97]" onClick={onPlace}>
          {sent ? <Check size={18} strokeWidth={2.5} className="tick" /> : t('Place order')}
        </button>
      </div>
    </>
  )
}

/**
 * Zee's Store on a phone, drawn after the real shop on a phone (18 Nov 2026): the top bar with the logo, the name and the
 * bag; the location, bio and fact pills; the chips; product cards with Buy; the black capsule at the bottom.
 */
function MiniStore({ count, onBuy, onBag, children }: { count: number; onBuy: (i: number) => void; onBag: () => void; children: ReactNode }) {
  const t = useT()
  const facts: [typeof Truck, string][] = [
    [Truck, t('Delivers to {n} areas', { n: 6 })],
    [Smartphone, t('Mobile money')],
    [Banknote, t('Cash on delivery')],
  ]
  const tabs: [typeof Store, string][] = [
    [Store, t('Shop')],
    [Search, t('Search')],
    [Share2, t('Share')],
    [Info, t('Info')],
  ]
  return (
    <div data-story-screen className="relative h-full overflow-hidden rounded-[43px] pt-12 text-ink">
      {/* The bar stands over the page: the bag hangs from behind it. */}
      <div className="absolute inset-x-0 top-0 z-10 bg-card pt-12">
        <div className="flex items-center gap-2.5 border-b border-line px-4 pb-2.5">
          <img src={`${L}/zee-logo.webp`} alt="" className="h-8 w-8 shrink-0 rounded-full" />
          <span className="display truncate text-[17px]">Zee's Store</span>
          <button type="button" tabIndex={-1} className="ml-auto flex h-8 shrink-0 items-center gap-1.5 rounded-full pr-1 pl-3 text-[12px] font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)]" onClick={onBag}>
            {t('Bag')}{' '}
            <span data-story-count key={count} className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[12px] ${count ? 'story-count bg-moto' : 'bg-ink text-white'}`}>
              <span>{count}</span>
            </span>
          </button>
        </div>
      </div>
      <div className="px-4 pt-[55px]">
        <p className="flex items-center gap-1 text-[11px] text-muted">
          <MapPin size={11} strokeWidth={1.75} /> Sinza Mori, Dar es Salaam
        </p>
        <p className="mt-1.5 text-[12px] leading-snug text-ink-2">Magauni ya kitenge na ankara. Delivery Dar nzima siku hiyo hiyo.</p>
        <div className="mt-2.5 flex gap-1.5 overflow-hidden">
          {facts.map(([I, label]) => (
            <span key={label} className="flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-well px-2.5 text-[10.5px] whitespace-nowrap text-ink-2">
              <I size={12} strokeWidth={1.75} /> {label}
            </span>
          ))}
        </div>
        <div className="mt-2.5 flex gap-1.5">
          {[`${t('All')} 10`, t('New in'), `${t('On sale')} 4`].map((c, i) => (
            <span key={c} className={`flex h-7 items-center rounded-full px-3 text-[11px] font-medium ${i === 0 ? 'bg-ink text-white' : 'text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line-strong)]'}`}>
              {c}
            </span>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-2.5 gap-y-3">
          {DEMO_PRODUCTS.map((p, i) => (
            <div key={p.name}>
              <div className="relative">
                {/* Low priority: otherwise the page preloads these photos ahead of its own words. */}
                <div data-story-photo={i} className="aspect-[4/5] overflow-hidden rounded-[12px] bg-well">
                  <img src={p.img} alt="" fetchPriority="low" className="h-full w-full object-cover" />
                </div>
                {p.off && <span className="absolute top-1.5 left-1.5 rounded-full bg-moto px-1.5 py-0.5 text-[10px] font-medium">{p.off}</span>}
                {/* 28 px to look at, 44 to touch. */}
                <button
                  type="button"
                  data-story-buy={i}
                  tabIndex={i > 1 ? -1 : undefined}
                  aria-label={`${t('Buy')}: ${p.name}`}
                  className="absolute right-1.5 bottom-1.5 flex h-7 items-center rounded-full bg-ink px-3 text-[11px] font-medium text-white ring-2 ring-white/90 transition-transform duration-100 after:absolute after:-inset-2 active:scale-90"
                  onClick={() => onBuy(i)}
                >
                  {t('Buy')}
                </button>
              </div>
              <p className="mt-1.5 truncate text-[11px]">{p.name}</p>
              <p className="text-[11px] font-medium">TSh {money(p.price)}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card via-card/90 to-transparent" />
      <div className="absolute inset-x-2.5 bottom-3 grid h-[54px] grid-cols-5 items-center gap-0.5 rounded-full bg-ink p-1 text-white shadow-[var(--shadow-float)]">
        {[tabs[0], tabs[1], null, tabs[2], tabs[3]].map((tab, i) =>
          tab ? (
            <span key={tab[1]} className={`flex h-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-full text-[9px] font-medium ${i === 0 ? 'bg-white/[0.09] text-white' : 'text-white/55'}`}>
              {(() => {
                const I = tab[0]
                return <I size={15} strokeWidth={1.75} className={i === 0 ? 'text-moto' : ''} />
              })()}
              <span className="max-w-full truncate px-0.5">{tab[1]}</span>
            </span>
          ) : (
            <span key="bag" className="relative mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
              <ShoppingBag size={17} strokeWidth={1.75} />
              {count > 0 && <span className="story-count absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-moto px-1 text-[9px] font-semibold text-ink ring-2 ring-ink">{count}</span>}
            </span>
          ),
        )}
      </div>
      {children}
    </div>
  )
}

/** A payment slip in the hero: fed out by the printer's mouth when its order lands, torn off by the one after it. */
function Printed({ order, torn }: { order: Order; torn: boolean }) {
  return (
    <div className={`${order.id ? 'story-print absolute inset-x-0 top-0' : ''} ${torn ? 'story-torn' : ''}`}>
      {order.id > 0 && <span className="print-mouth" />}
      <div className="print-gate">
        <div className="print-paper">
          <PaymentSlip order={order} />
        </div>
      </div>
    </div>
  )
}

/** What an order says: its first product, "+1" for the rest, and who bought it. */
function orderText(o: Order, t: ReturnType<typeof useT>) {
  const p = DEMO_PRODUCTS[o.items[0]]
  return { p, what: `${p.name}${p.size === 'Free size' ? '' : ` · ${t('Size {value}', { value: p.size })}`}${o.items.length > 1 ? ` +${o.items.length - 1}` : ''}` }
}

/** The notification a seller gets. `under`: how many newer ones have landed on it. */
function NewOrderCard({ order, under, className = '' }: { order: Order; under: number; className?: string }) {
  const t = useT()
  const { p, what } = orderText(order, t)
  return (
    <div data-order={order.id} data-under={under} className={`w-[288px] rounded-[22px] bg-card p-4 text-ink shadow-[var(--shadow-float)] ring-1 ring-line ${className}`}>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <span className={`signal ${order.id ? 'story-signal' : ''}`} /> {t('New order')}
        </p>
        <p className="meta">{t('now')}</p>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <img src={p.img} alt="" fetchPriority="low" className="h-[52px] w-[42px] shrink-0 rounded-[8px] object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium">{p.buyer}</p>
          <p className="truncate text-[12px] text-muted">{what}</p>
        </div>
        <p className="font-mono text-[13px]">{money(order.total)}</p>
      </div>
      <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-[12px] text-ink-2">
        <MapPin size={13} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">{p.at}</span>
      </p>
    </div>
  )
}

/** The same order as one row: the small picture above the title of the sign-up screen on phones. */
export function NewOrderRow({ order = { id: 0, items: [0], total: 60_000 }, className = '' }: { order?: Order; className?: string }) {
  const t = useT()
  const { p } = orderText(order, t)
  return (
    <div data-order={order.id} className={`flex items-center gap-3 rounded-[18px] bg-card p-2.5 pr-4 text-ink shadow-[var(--shadow-float)] ring-1 ring-line ${className}`}>
      <img src={p.img} alt="" fetchPriority="low" className="h-[52px] w-[42px] shrink-0 rounded-[8px] object-cover" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-[14px] font-medium">
          <span className={`signal shrink-0 ${order.id ? 'story-signal' : ''}`} /> <span className="truncate">{t('New order: {total}', { total: `TSh ${money(order.total)}` })}</span>
        </p>
        <p className="mt-0.5 truncate text-[12px] text-muted">
          {p.buyer} · {p.name}
        </p>
      </div>
      <p className="meta shrink-0">{t('now')}</p>
    </div>
  )
}

/** The signature: a receipt slip, here showing what Shopi checked in the buyer's SMS. */
function PaymentSlip({ order }: { order: Order }) {
  const t = useT()
  const p = DEMO_PRODUCTS[order.items[0]]
  return (
    <div className="w-[264px] text-ink drop-shadow-[0_18px_30px_rgb(10_10_10/0.16)]">
      <div className="receipt px-4 pt-4 pb-5">
        <div className="flex items-baseline justify-between">
          <p className="text-[13px] font-semibold">{t('Payment checked')}</p>
          <p className="code text-[11px] text-muted">{p.code}</p>
        </div>
        <ul className="mt-3 space-y-2 text-[12px]">
          {[
            [t('Amount'), `TSh ${money(order.total)}`],
            [t('Paid to'), 'ZEES STORE'],
            [t('Transaction'), p.txn],
          ].map(([k, v]) => (
            <li key={k} className="flex items-center gap-2">
              <CircleCheck size={15} strokeWidth={1.75} className="shrink-0 text-ok" />
              <span className="text-ink-2">{k}</span>
              <span className="ml-auto font-mono text-[11px]">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const CARD = 'w-full max-w-[300px] rounded-[18px] bg-card shadow-[0_1px_2px_rgb(10_10_10/0.06),0_12px_24px_-12px_rgb(10_10_10/0.18)]'
const wait = (ms: number) => ({ '--wait': `${ms}ms` }) as CSSProperties

/**
 * Step 1: the shop's name is typed onto its link, "Available" comes up, the lock springs off and the shutter goes up on
 * the shop. Played when first seen (on a laptop the three steps follow each other); a tap plays it again.
 */
export function LinkPreview() {
  const t = useT()
  const { ref, stage, run, again } = useStage<HTMLDivElement>(0.8)
  const name = 'zees-store'
  const [typed, setTyped] = useState(name.length)
  useEffect(() => {
    if (stage === 'wait') setTyped(0)
    if (stage !== 'go') return
    setTyped(0)
    // Two thumbs: quick inside a word, slower over the hyphen.
    let at = 260
    const ids = [70, 95, 60, 80, 210, 150, 70, 85, 60, 90].map((ms, i) => setTimeout(() => setTyped(i + 1), (at += ms)))
    return () => ids.forEach(clearTimeout)
  }, [stage, run])
  return (
    <div ref={ref} data-stage={stage} className={`${CARD} @container p-3.5`} onClick={again}>
      <div className="flex h-11 items-center gap-0.5 rounded-[12px] px-3 text-[14px] whitespace-nowrap shadow-[inset_0_0_0_1.5px_var(--color-ink)]">
        <span className="text-muted">shopi.tz/</span>
        <span>{name.slice(0, typed)}</span>
        <span className="ml-0.5 h-4 w-px bg-ink" />
        <span key={run} className="link-ok ml-auto flex items-center gap-1 text-[12px] text-ok">
          <Check size={13} strokeWidth={2.5} />
          {/* A narrow card keeps the link whole and says it with the tick alone. */}
          <span className="hidden @min-[240px]:inline">{t('Available')}</span>
        </span>
      </div>
      {/* The shop behind its shutter. */}
      <div key={`shop${run}`} className="shopfront relative mt-3 overflow-hidden rounded-[12px] bg-well">
        <div className="grid grid-cols-3 gap-1.5 px-1.5 pt-3.5 pb-1.5">
          {['jua', 'zumaridi', 'bahari'].map((p) => (
            <img key={p} src={`${L}/${p}.webp`} alt="" loading="lazy" className="h-[74px] w-full rounded-[8px] object-cover object-[50%_20%]" />
          ))}
        </div>
        <span className="shutter absolute inset-0">
          <span className="shutter-lock absolute bottom-2 left-1/2 -ml-[7px] h-3.5 w-3.5 rounded-full bg-moto" />
        </span>
        <span className="absolute inset-x-0 top-0 h-2 bg-ink" />
      </div>
    </div>
  )
}

/** Step 2: the product is held up, a pin goes in, and the card is let go: it swings on the pin and comes to rest. */
export function ProductPreview() {
  const t = useT()
  const { ref, stage, run, again } = useStage<HTMLDivElement>(0.8)
  return (
    <div ref={ref} data-stage={stage} className="w-full max-w-[300px]" style={wait(1150)} onClick={again}>
      <div key={run} className="pinned relative">
        <div className={`${CARD} flex gap-3 p-3`}>
          <img src={`${L}/jua.webp`} alt="" fetchPriority="low" className="h-[120px] w-24 shrink-0 rounded-[12px] object-cover" />
          <div className="min-w-0 py-1">
            <p className="truncate text-[14px] font-medium">Gauni la Jua</p>
            <p className="text-[14px] text-ink-2">TSh 60,000</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {['S', 'M', 'L', 'XL'].map((s) => (
                <span key={s} className={`flex h-7 min-w-8 items-center justify-center rounded-full px-2 text-[11px] font-medium ${s === 'M' ? 'bg-ink text-white' : 'shadow-[inset_0_0_0_1px_var(--color-line-strong)]'}`}>
                  {s}
                </span>
              ))}
            </div>
            <p className="meta mt-2">{t('{n} in stock', { n: 12 })}</p>
          </div>
        </div>
        <span className="pin absolute -top-1.5 left-1/2 -ml-2 h-4 w-4 rounded-full bg-moto shadow-[0_1px_0_rgb(10_10_10/0.18),0_5px_6px_-1px_rgb(10_10_10/0.3)]" />
      </div>
    </div>
  )
}

/** Step 3: the link is thrown from the side into the bio; the profile rocks as it lands, and the ring of a new story draws. */
export function BioPreview() {
  const { ref, stage, run, again } = useStage<HTMLDivElement>(0.8)
  return (
    <div ref={ref} data-stage={stage} className="w-full max-w-[300px]" style={wait(2250)} onClick={again}>
      <div key={run} className={`bio ${CARD} relative p-4`}>
        <div className="flex items-center gap-3">
          <span className="relative p-[2px]">
            <img src={`${L}/zee-logo.webp`} alt="" className="h-11 w-11 rounded-full" />
            <svg viewBox="0 0 52 52" className="absolute -inset-0.5 -rotate-90" aria-hidden>
              <circle cx={26} cy={26} r={25} fill="none" className="stroke-line-strong" strokeWidth={1.5} />
              <circle cx={26} cy={26} r={25} fill="none" pathLength={1} className="bio-ring stroke-moto" strokeWidth={2} strokeLinecap="round" strokeDasharray="1 1" />
            </svg>
          </span>
          <div className="flex flex-1 justify-around text-center">
            {[
              ['48', 'posts'],
              ['6.2k', 'followers'],
            ].map(([n, l]) => (
              <span key={l}>
                <span className="block text-[13px] font-semibold">{n}</span>
                <span className="block text-[11px] text-muted">{l}</span>
              </span>
            ))}
          </div>
          <InstagramIcon size={18} className="text-ink-2" />
        </div>
        <p className="mt-3 text-[12px] font-semibold">zees.store</p>
        <p className="text-[12px] text-ink-2">Kitenge na ankara · Sinza, Dar</p>
        <span className="bio-throw mt-1 inline-block">
          <span className="bio-link inline-flex items-center gap-1 rounded-full bg-moto-soft px-2 py-0.5 text-[12px] font-medium text-moto-ink">shopi.tz/zees-store</span>
        </span>
      </div>
    </div>
  )
}

/** A buyer's mobile money SMS, as it arrives on the phone. */
export function SmsBubble() {
  return (
    <div className="max-w-[340px] rounded-[22px] rounded-bl-[6px] bg-[#232220] px-4 py-3 font-mono text-[12.5px] leading-relaxed text-white/85">
      QK48ZX91 Confirmed. TSh60,000.00 paid to ZEES STORE on 9/11/26 at 4:12 PM. New balance is TSh41,250.00.
    </div>
  )
}

/** What the seller sees once an order is paid. "Mark as sent" works: the order goes on its way, then it is delivered. */
export function OrderPreview({ className = '' }: { className?: string }) {
  const t = useT()
  const { ref, stage } = useStage<HTMLDivElement>(0.3)
  const [step, setStep] = useState(0)
  const says = [
    [t('Confirmed'), t('Paid. Pack it and send it'), t('Mark as sent')],
    [t('On the way'), t('On the way'), t('Mark delivered')],
    [t('Delivered'), t('Delivered'), t('Delivered')],
  ][step]
  return (
    <div ref={ref} data-stage={stage} className={`w-full max-w-[380px] space-y-3 text-ink ${className}`}>
      <div className="relative z-[1] rounded-[22px] bg-card p-5 shadow-[0_1px_2px_rgb(10_10_10/0.06),0_16px_32px_-16px_rgb(10_10_10/0.2)]">
        <div className="flex items-center justify-between">
          <p className="code text-[15px]">#HAN8RG</p>
          <span className="flex items-center gap-1.5 text-[12px] text-ink-2">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" /> {says[0]}
          </span>
        </div>
        <p className="mt-3 text-[16px] font-semibold">{says[1]}</p>
        <div className="mt-4 grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="relative h-1.5 overflow-hidden rounded-full bg-raised">
              {i <= step + 2 && <span key={String(i === step + 2)} className={`order-bar absolute inset-0 rounded-full ${i === step + 2 && step < 2 ? 'bg-moto' : 'bg-ink'}`} style={{ '--n': step ? 0 : i } as CSSProperties} />}
            </span>
          ))}
        </div>
        <button
          type="button"
          className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 overflow-hidden rounded-full bg-ink text-[14px] font-medium text-white transition-transform duration-100 active:scale-[0.97]"
          onClick={() => setStep((step + 1) % 3)}
        >
          <span key={step} className={`flex items-center gap-1.5 ${step ? 'label-in' : ''}`}>
            {step === 2 && <Check size={16} strokeWidth={2.5} className="tick" />}
            {says[2]}
          </span>
        </button>
      </div>
      <div className="order-buyer rounded-[22px] bg-card p-5 shadow-[0_1px_2px_rgb(10_10_10/0.06),0_16px_32px_-16px_rgb(10_10_10/0.2)]">
        <p className="text-[12px] text-muted">{t('Buyer')}</p>
        <p className="mt-1 text-[16px] font-semibold">Lulu Mbwambo</p>
        <p className="code text-[13px] text-ink-2">+255 713 456 789</p>
        <p className="mt-3 flex items-start gap-2 text-[13px] leading-5">
          <MapPin size={15} strokeWidth={1.6} className="mt-0.5 shrink-0 text-muted" />
          <span>
            <span className="font-medium">Mikocheni</span>
            <span className="block text-ink-2">Mikocheni B, karibu na Shoppers Plaza, geti la bluu</span>
          </span>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
            <PhoneIcon size={14} strokeWidth={1.6} /> {t('Call')}
          </span>
          <span className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-medium text-white">
            <WhatsAppMark size={16} /> WhatsApp
          </span>
        </div>
        <span className="mt-2 flex h-10 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)]">
          <WhatsAppMark size={16} /> {t('Send to rider on WhatsApp')}
        </span>
      </div>
    </div>
  )
}
