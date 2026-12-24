import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Check, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Wordmark, useEntrance } from '#/components/ui'
import { keepStart } from '#/lib/setup'
import { SITE, canonical } from '#/lib/seo'

/**
 * The invoices page (25 Nov 2026), for clearing and forwarding agents, transport companies and anyone who bills
 * clients: the promise, a short film and one button. English only, like the documents
 * themselves. `?k=clearing` or `?k=transport` only changes the line above the title
 * and, for clearing agents, the kind of business chosen at setup (`keepStart`).
 */
type Who = 'clearing' | 'transport'

const FILM = '/video/invoices-explainer.v1.mp4'
const POSTER = '/video/invoices-explainer.v1.webp'
const SHARE_IMAGE = `${SITE}/images/invoices-share.v1.png`
const LEAD =
  'Make a quotation on your phone, turn it into an invoice when the client agrees, and send it on WhatsApp. In TSh or US dollars, with VAT only on the lines that carry it.'

export const Route = createFileRoute('/invoices')({
  validateSearch: (s: Record<string, unknown>): { k?: Who } => ({ k: s.k === 'clearing' || s.k === 'transport' ? s.k : undefined }),
  head: () => ({
    meta: [
      { title: 'Free invoices and quotations · Shopi' },
      { name: 'description', content: LEAD },
      { property: 'og:title', content: 'Your invoices and quotations. Free.' },
      { property: 'og:description', content: LEAD },
      { property: 'og:url', content: `${SITE}/invoices` },
      { property: 'og:image', content: SHARE_IMAGE },
    ],
    links: [canonical('/invoices')],
  }),
  component: InvoicesPage,
})

const WHO: Record<Who | 'any', string> = {
  clearing: 'For clearing and forwarding agents',
  transport: 'For transport and logistics companies',
  any: 'For businesses that bill their clients',
}

function InvoicesPage() {
  const { session } = Route.useRouteContext()
  const { k } = Route.useSearch()
  const rise = useEntrance()
  const rise2 = useEntrance('rise-2')

  // Whoever signs up from here starts the setup with "I send them an invoice" chosen (and clearing and forwarding
  // from `?k=clearing`). Kept on the phone, since sign-up happens on another page.
  useEffect(() => {
    if (!session.shop) keepStart(k === 'clearing' ? 'clearing' : null)
  }, [k, session.shop])

  const action = session.shop
    ? { to: '/app/invoices/new' as const, label: 'Make an invoice' }
    : session.user
      ? { to: '/onboard' as const, label: 'Finish setting up' }
      : { to: '/signup' as const, label: 'Make your first invoice' }

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-page text-ink">
      <header className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between px-4 md:h-20 md:px-10">
        <Link to="/" aria-label="Shopi">
          <Wordmark className="h-[22px] w-auto md:h-[24px]" />
        </Link>
        {!session.user && (
          <Link to="/login" className="flex min-h-11 items-center rounded-full px-3 text-14 font-medium text-ink-2 transition-colors hover:text-ink">
            Log in
          </Link>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-[1180px] flex-1 content-start gap-8 px-4 pt-4 pb-12 md:px-10 md:pt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:grid-rows-[auto_1fr] lg:gap-x-20 lg:gap-y-10 lg:pt-12 lg:pb-20 xl:grid-cols-[minmax(0,1fr)_minmax(0,480px)]">
        {/* 1. The promise */}
        <section className={`lg:col-start-1 lg:row-start-1 lg:self-end ${rise}`}>
          <p className="inline-flex rounded-full bg-card px-3.5 py-1.5 text-14 font-medium text-ink-2 ring-1 ring-line">{WHO[k ?? 'any']}</p>
          <h1 className="display mt-5 text-40 text-balance sm:text-56 xl:text-72">Your invoices and quotations. Free.</h1>
          <p className="mt-5 max-w-[34rem] text-17 leading-relaxed text-ink-2 md:mt-6">{LEAD}</p>
        </section>

        {/* 2. The short film */}
        <section className={`lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center ${rise2}`} aria-label="A short film of an invoice on Shopi">
          <Film />
        </section>

        {/* 3. One button */}
        <section className={`lg:col-start-1 lg:row-start-2 lg:self-start ${rise2}`}>
          <Link to={action.to} search={action.to === '/signup' ? { for: 'invoices' } : undefined} className="btn btn-lg w-full gap-2 sm:w-auto sm:px-8">
            {action.label} <ArrowRight size={18} strokeWidth={1.75} />
          </Link>
          <ul className="mt-6 grid max-w-[26rem] grid-cols-2 gap-x-6 gap-y-2.5 text-14 text-ink-2">
            {['Free, no time limit', 'No card needed', 'Unlimited invoices', 'TSh and US dollars'].map((x) => (
              <li key={x} className="flex items-center gap-2">
                <Check size={16} strokeWidth={2.25} className="shrink-0 text-ink" /> {x}
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-[34rem] border-t border-line pt-5 text-13 leading-relaxed text-muted">
            Why is it free? Shopi earns from Tembo, an optional yearly plan for shops that want more. Invoices on the free
            plan carry a small “Made with Shopi” line.
          </p>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center gap-x-5 gap-y-2 px-4 pb-8 text-13 text-muted md:px-10">
        <span>Shopi is made by Driftmark Technologies Limited, Dar es Salaam.</span>
        <Link to="/privacy" className="transition-colors hover:text-ink">
          Privacy
        </Link>
        <Link to="/terms" className="transition-colors hover:text-ink">
          Terms
        </Link>
        <a href="mailto:hello@shopi.tz" className="transition-colors hover:text-ink">
          hello@shopi.tz
        </a>
      </footer>
    </div>
  )
}

/**
 * The film plays once, muted, as the page opens (never on a loop), and ends on its last card with "Play again". With
 * reduced motion, or where the phone refuses to play it unasked, it waits on its first frame for a tap.
 */
function Film() {
  const ref = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'playing' | 'waiting' | 'ended'>('playing')

  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setState('waiting')
    v.play().catch(() => setState('waiting'))
  }, [])

  const play = () => {
    const v = ref.current
    if (!v) return
    v.currentTime = 0
    setState('playing')
    v.play().catch(() => setState('waiting'))
  }

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[480px] overflow-hidden rounded-28 bg-card ring-1 ring-line">
      <video
        ref={ref}
        src={FILM}
        poster={POSTER}
        muted
        playsInline
        preload="auto"
        onEnded={() => setState('ended')}
        className="size-full object-cover"
        aria-describedby="film-words"
      />
      <p id="film-words" className="sr-only">
        A clearing invoice made on a phone: an agency fee of USD 350 with VAT at 18%, port charges and a delivery order fee
        with no VAT, a total of USD 1,833. It is sent on WhatsApp as a link, the client opens it, and it shows as paid.
        Invoices and quotations on Shopi are free.
      </p>
      {state !== 'playing' && (
        <button type="button" onClick={play} className="btn btn-sm absolute bottom-4 left-1/2 -translate-x-1/2 gap-2 shadow-float">
          {state === 'ended' ? <RotateCcw size={16} strokeWidth={1.75} /> : <Play size={16} strokeWidth={1.75} />}
          {state === 'ended' ? 'Play again' : 'Play'}
        </button>
      )}
    </div>
  )
}
