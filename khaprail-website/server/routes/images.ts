import type { IncomingMessage, ServerResponse } from "node:http"
import { encodeStoragePath, storagePathForPublicImage } from "../../src/lib/seo/image-names.js"

// GET /images/products/<seo-name>.jpg and /images/media/<bucket>/<path>
//
// Serves the photos stored in Supabase Storage from the site's own domain.
// Storage answers every public file with `X-Robots-Tag: none`, which keeps
// photos out of Google Images. This route fetches the (resized) file and sends
// it WITHOUT that header, under a descriptive file name
// (src/lib/seo/image-map.ts). See 00-PROGRESS.md batch 64.
//
// Only raster images of this project's own public buckets are ever served. If
// Storage cannot be reached, the visitor is redirected to the stored file, so a
// problem here never leaves a page without photos.
//
// Plain node:http types, not Express ones: vite.config.ts mounts the same
// handler for `npm run dev` and for the prerender's preview server.

const MAX_SIDE = 2500 // Storage's own limit
const DEFAULT_WIDTH = 1600
const DEFAULT_QUALITY = 82
const MAX_BYTES = 12 * 1024 * 1024
const CACHE_BYTES = 48 * 1024 * 1024
const TIMEOUT_MS = 12_000
const CACHE_CONTROL = "public, max-age=2592000, stale-while-revalidate=604800"
// No SVG: a script inside one would run on this domain.
const ALLOWED_TYPE = /^image\/(jpeg|jpg|pjpeg|png|webp|avif|gif)\b/i

interface CachedImage {
  body: Buffer
  type: string
  etag: string
}
type Result = CachedImage | "missing" | "failed"

// Small in-memory LRU (a Map keeps insertion order) so repeat views do not go
// back to Storage, plus in-flight sharing for simultaneous requests.
const cache = new Map<string, CachedImage>()
let cacheBytes = 0
const inFlight = new Map<string, Promise<Result>>()

function remember(key: string, image: CachedImage): void {
  cache.set(key, image)
  cacheBytes += image.body.length
  for (const [oldKey, old] of cache) {
    if (cacheBytes <= CACHE_BYTES) break
    cache.delete(oldKey)
    cacheBytes -= old.body.length
  }
}

function intParam(params: URLSearchParams, name: string, min: number, max: number): number | null {
  const raw = params.get(name)
  if (!raw || !/^\d{1,5}$/.test(raw)) return null
  return Math.min(max, Math.max(min, Number(raw)))
}

/** Normalized Storage transform query: unknown or out-of-range values are dropped, so they cannot fill the cache. */
function transformQuery(params: URLSearchParams): string {
  const width = intParam(params, "width", 16, MAX_SIDE)
  const height = intParam(params, "height", 16, MAX_SIDE)
  const out = new URLSearchParams()
  if (!width && !height) out.set("width", String(DEFAULT_WIDTH))
  if (width) out.set("width", String(width))
  if (height) out.set("height", String(height))
  out.set("quality", String(intParam(params, "quality", 20, 100) ?? DEFAULT_QUALITY))
  const resize = params.get("resize")
  // "cover" needs both sides; with one side "contain" keeps the whole photo.
  out.set("resize", width && height && (resize === "cover" || resize === "fill") ? resize : "contain")
  if (params.get("format") === "webp") out.set("format", "webp")
  return out.toString()
}

async function fetchImage(url: string): Promise<Result> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: "image/jpeg,image/png,image/*;q=0.8" } })
    if (!res.ok) {
      await res.body?.cancel()
      // Storage reports an unknown object as 400 or 404.
      return res.status === 404 || res.status === 400 ? "missing" : "failed"
    }
    const type = res.headers.get("content-type") ?? ""
    if (!ALLOWED_TYPE.test(type) || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) {
      await res.body?.cancel()
      return "failed"
    }
    const body = Buffer.from(await res.arrayBuffer())
    if (body.length === 0 || body.length > MAX_BYTES) return "failed"
    return { body, type, etag: `"${body.length.toString(16)}-${hash(body)}"` }
  } catch {
    return "failed"
  }
}

/** FNV-1a over the bytes: enough to tell two versions of one photo apart for ETags. */
function hash(body: Buffer): string {
  let h = 0x811c9dc5
  for (const byte of body) h = Math.imul(h ^ byte, 0x01000193) >>> 0
  return h.toString(16)
}

async function load(base: string, objectPath: string, query: string): Promise<Result> {
  const key = `${objectPath}?${query}`
  const hit = cache.get(key)
  if (hit) {
    cache.delete(key)
    cache.set(key, hit)
    return hit
  }
  const pending = inFlight.get(key)
  if (pending) return pending
  const work = (async () => {
    const encoded = encodeStoragePath(objectPath)
    let result = await fetchImage(`${base}/storage/v1/render/image/public/${encoded}?${query}`)
    // The resizer refuses some files (e.g. over its size limit): use the original.
    if (typeof result === "string") result = await fetchImage(`${base}/storage/v1/object/public/${encoded}`)
    if (typeof result !== "string") remember(key, result)
    return result
  })().finally(() => inFlight.delete(key))
  inFlight.set(key, work)
  return work
}

function plain(res: ServerResponse, status: number, text: string): void {
  res.statusCode = status
  res.setHeader("Content-Type", "text/plain; charset=utf-8")
  res.setHeader("Cache-Control", "public, max-age=60")
  res.end(text)
}

export async function imagesHandler(req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> {
  // `originalUrl` is set by Express and Connect; `url` may have a mount path cut off.
  const rawUrl = (req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url ?? "/"
  const q = rawUrl.indexOf("?")
  const rawPath = q === -1 ? rawUrl : rawUrl.slice(0, q)
  if (!rawPath.startsWith("/images/") || (req.method !== "GET" && req.method !== "HEAD")) return next()

  let pathname: string
  try {
    pathname = decodeURIComponent(rawPath)
  } catch {
    return plain(res, 400, "Bad request")
  }
  const objectPath = pathname.includes("\0") ? null : storagePathForPublicImage(pathname)
  if (!objectPath) return plain(res, 404, "Not found")
  const base = process.env.VITE_SUPABASE_URL?.replace(/\/+$/, "")
  if (!base) return plain(res, 503, "Image storage is not configured")

  const result = await load(base, objectPath, transformQuery(new URLSearchParams(q === -1 ? "" : rawUrl.slice(q + 1))))
  if (result === "missing") return plain(res, 404, "Not found")
  if (result === "failed") {
    console.warn(`[images] could not load ${objectPath} - redirecting to storage`)
    res.statusCode = 302
    res.setHeader("Cache-Control", "no-store")
    res.setHeader("Location", `${base}/storage/v1/object/public/${encodeStoragePath(objectPath)}`)
    res.end()
    return
  }

  res.setHeader("Cache-Control", CACHE_CONTROL)
  res.setHeader("ETag", result.etag)
  res.setHeader("X-Content-Type-Options", "nosniff")
  if (req.headers["if-none-match"] === result.etag) {
    res.statusCode = 304
    res.end()
    return
  }
  res.statusCode = 200
  res.setHeader("Content-Type", result.type)
  res.setHeader("Content-Length", result.body.length)
  res.end(req.method === "HEAD" ? undefined : result.body)
}

