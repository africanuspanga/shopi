import { useCallback, useEffect, useState } from 'react'

/** Lines are keyed by product and size, like "abc123" or "abc123|M". */
type Lines = Record<string, number>
const key = (shopId: string) => `shopi_cart_${shopId}`

export const lineKey = (productId: string, size?: string | null) => (size ? `${productId}|${size}` : productId)
export function parseLine(line: string) {
  const i = line.indexOf('|')
  return i < 0 ? { productId: line, size: null } : { productId: line.slice(0, i), size: line.slice(i + 1) }
}

/** Bags the phone refused to save (storage full or switched off): kept here for this visit. Only ever filled in a browser. */
const unsaved = new Map<string, Lines>()

function read(shopId: string): Lines {
  const here = unsaved.get(shopId)
  if (here) return here
  try {
    return JSON.parse(localStorage.getItem(key(shopId)) ?? '{}')
  } catch {
    return {}
  }
}

/** Told to every `useCart` of a shop in this tab when one of them changes the bag. */
const CART_EVENT = 'shopi:cart'

export type Cart = ReturnType<typeof useCart>

export function useCart(shopId: string) {
  const [cart, setCart] = useState<Lines>({})
  // The bag lives on the phone, so the server and the first render can't know it. False until it has been read.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    setCart(read(shopId))
    setReady(true)
    const onStorage = (e: StorageEvent) => e.key === key(shopId) && setCart(read(shopId))
    // The same tab: the AI assistant's sheet puts a product in the bag while the page's own bag count is showing.
    const onSame = (e: Event) => (e as CustomEvent<string>).detail === shopId && setCart(read(shopId))
    window.addEventListener('storage', onStorage)
    window.addEventListener(CART_EVENT, onSame)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(CART_EVENT, onSame)
    }
  }, [shopId])

  // Every change starts from the bag the phone holds at that moment, never from `cart`: on a slow phone a tap can land
  // before the saved bag has been read, and adding to the empty `cart` of that moment saved a new bag over the old one.
  const change = useCallback(
    (next: (bag: Lines) => Lines) => {
      const clean = Object.fromEntries(Object.entries(next(read(shopId))).filter(([, q]) => q > 0))
      setCart(clean)
      try {
        localStorage.setItem(key(shopId), JSON.stringify(clean))
        unsaved.delete(shopId)
      } catch {
        unsaved.set(shopId, clean)
      }
      window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: shopId }))
    },
    [shopId],
  )

  return {
    cart,
    ready,
    count: Object.values(cart).reduce((s, q) => s + q, 0),
    lines: Object.entries(cart).map(([line, qty]) => ({ line, qty, ...parseLine(line) })),
    set: (line: string, qty: number) => change((bag) => ({ ...bag, [line]: qty })),
    add: (line: string, qty = 1) => change((bag) => ({ ...bag, [line]: (bag[line] ?? 0) + qty })),
    clear: () => change(() => ({})),
  }
}
