import { publicImageUrl } from "@/lib/seo/image-names"

// Turns a stored Supabase Storage photo URL into the site's own image address
// (/images/..., see lib/seo/image-names.ts) with a size. The Express route
// server/routes/images.ts fetches the resized file from Storage's
// `/render/image/public/...` endpoint, so admin uploads of any size are still
// delivered as small WebP files, as they were when pages called that endpoint
// directly (SEO/perf batch A, 2026-09-10).
//
// The address WITHOUT a query string is the one Google should index: it is the
// `src` of every <img>, the sitemap entry and the JSON-LD image. Sized variants
// only appear in `srcset`, so each photo has a single indexable URL.
const STORAGE_OBJECT_PATH = "/storage/v1/object/public/"

export function isSupabaseStorageUrl(url: string): boolean {
  return url.includes(STORAGE_OBJECT_PATH)
}

export interface ImageTransformOptions {
  /** Target display width in CSS px — pass the actual rendered slot size, not the source's. */
  width: number
  height?: number
  /** When true, `width`/`height` are the exact PIXEL size to request (no 2x retina doubling) — used to build `srcset` candidates. */
  exactPixels?: boolean
  /** 20-100, defaults to 75 (Supabase's own recommended default — visually lossless for photos at this size). */
  quality?: number
  /** "cover" (default) matches this site's near-universal `object-cover` usage. */
  resize?: "cover" | "contain" | "fill"
  format?: "webp"
}

/** Caller should check `isSupabaseStorageUrl(url)` first — non-Storage URLs (local bundled assets, external links) are returned unchanged. */
export function transformStorageImage(url: string, options: ImageTransformOptions): string {
  if (!isSupabaseStorageUrl(url)) return url
  const params = new URLSearchParams()
  // Requests slightly above the CSS display size (2x) so the image still
  // reads sharply on high-DPI ("Retina") phone/laptop screens.
  const scale = options.exactPixels ? 1 : 2
  params.set("width", String(Math.round(options.width * scale)))
  if (options.height) params.set("height", String(Math.round(options.height * scale)))
  params.set("quality", String(options.quality ?? 75))
  params.set("resize", options.resize ?? "cover")
  if (options.format) params.set("format", options.format)
  return `${publicImageUrl(url)}?${params.toString()}`
}
