import { env } from 'cloudflare:workers'

/**
 * Files under /video (the invoices page's film). Cloudflare's static files answer a Range request with the whole file,
 * and Safari on iPhones asks for a film in parts and gives up on a server that can't send one. So these paths reach the
 * Worker first (`run_worker_first` in wrangler.jsonc) and the part is cut here. The films are small (under 1 MB): they
 * fit in memory whole. A new film gets a new name (`.v2`), so phones may keep a copy for good.
 */
export const VIDEO = /^\/video\//

export async function serveVideo(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  const range = request.headers.get('range')
  const file = await env.ASSETS.fetch(new Request(request.url, { method: range ? 'GET' : request.method, headers: range ? {} : request.headers }))
  if (file.status !== 200) return file
  const headers = new Headers(file.headers)
  headers.set('Accept-Ranges', 'bytes')
  headers.set('Cache-Control', 'public, max-age=31536000, immutable')
  // One part, "bytes=0-1", "bytes=500-" or "bytes=-500". Anything else gets the whole file, as the standard allows.
  const asked = /^bytes=(\d*)-(\d*)$/.exec(range?.trim() ?? '')
  if (!asked || (!asked[1] && !asked[2])) return new Response(request.method === 'HEAD' ? null : file.body, { headers })
  const all = await file.arrayBuffer()
  const size = all.byteLength
  const from = asked[1] ? Number(asked[1]) : Math.max(0, size - Number(asked[2]))
  const to = asked[1] && asked[2] ? Math.min(Number(asked[2]), size - 1) : size - 1
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, 'Accept-Ranges': 'bytes' } })
  headers.set('Content-Range', `bytes ${from}-${to}/${size}`)
  headers.set('Content-Length', String(to - from + 1))
  return new Response(request.method === 'HEAD' ? null : all.slice(from, to + 1), { status: 206, headers })
}
