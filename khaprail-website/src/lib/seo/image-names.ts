import { IMAGE_MAP } from "./image-map.js"

// Public image addresses on the site's own domain (image SEO, 2026-12-16).
//
// Photos are stored in Supabase Storage, which sends `X-Robots-Tag: none` with
// every public file, so Google may not index them there. Pages, structured data
// and the sitemap therefore use these addresses, which server/routes/images.ts
// answers by fetching the stored file:
//
//   /images/products/<seo-name>.jpg          photos listed in image-map.ts
//   /images/media/<bucket>/<object path>     every other Storage image
//   /images/<size>/products/... or /media/... the same photo resized, e.g.
//                                            /images/w480-h480-q75-cover-webp/products/<seo-name>.jpg
//
// The size is part of the PATH, not a query string: on the live host the query
// string of image requests did not take effect (every size came back as the
// full photo, 2026-12-16).
//
// Pure functions, shared by the client and the Express server.

export const PRODUCT_IMAGE_PREFIX = "/images/products/"
export const MEDIA_IMAGE_PREFIX = "/images/media/"

export interface ImageSize {
  width?: number
  height?: number
  quality: number
  resize: "cover" | "contain" | "fill"
  webp?: boolean
}

/** A public image address (as returned by publicImageUrl) at a given size. */
export function sizedImageUrl(publicUrl: string, size: ImageSize): string {
  if (!publicUrl.startsWith("/images/")) return publicUrl
  const spec = [
    size.width ? `w${size.width}` : "",
    size.height ? `h${size.height}` : "",
    `q${size.quality}`,
    size.resize,
    size.webp ? "webp" : "",
  ]
    .filter(Boolean)
    .join("-")
  return `/images/${spec}/${publicUrl.slice("/images/".length)}`
}

const SIZE_SEGMENT = /^\/images\/(?:w(\d{1,4})-)?(?:h(\d{1,4})-)?q(\d{1,3})-(cover|contain|fill)(-webp)?\/(.+)$/

/** Splits a requested pathname into its size (null when it has none) and the plain public image pathname. */
export function parseSizedImage(pathname: string): { size: ImageSize | null; pathname: string } {
  const m = SIZE_SEGMENT.exec(pathname)
  if (!m) return { size: null, pathname }
  return {
    size: {
      width: m[1] ? Number(m[1]) : undefined,
      height: m[2] ? Number(m[2]) : undefined,
      quality: Number(m[3]),
      resize: m[4] as ImageSize["resize"],
      webp: !!m[5],
    },
    pathname: `/images/${m[6]}`,
  }
}
const STORAGE_OBJECT_PATH = "/storage/v1/object/public/"

const PATH_BY_NAME = new Map(Object.entries(IMAGE_MAP).map(([path, [name]]) => [name, path]))

/** "<bucket>/<object path>" (decoded) of a Supabase Storage public URL, or null for any other URL. */
export function storagePathOf(url: string): string | null {
  const i = url.indexOf(STORAGE_OBJECT_PATH)
  if (i === -1) return null
  const raw = url.slice(i + STORAGE_OBJECT_PATH.length).split(/[?#]/)[0]
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function encodeStoragePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/")
}

/** The site-relative public address of a stored image; a URL that is not a Storage URL is returned unchanged. */
export function publicImageUrl(url: string): string {
  const path = storagePathOf(url)
  if (!path) return url
  const entry = IMAGE_MAP[path]
  return entry ? `${PRODUCT_IMAGE_PREFIX}${entry[0]}` : `${MEDIA_IMAGE_PREFIX}${encodeStoragePath(path)}`
}

/** "<bucket>/<object path>" behind a decoded public image pathname, or null when it is not one. */
export function storagePathForPublicImage(pathname: string): string | null {
  if (pathname.startsWith(PRODUCT_IMAGE_PREFIX)) return PATH_BY_NAME.get(pathname.slice(PRODUCT_IMAGE_PREFIX.length)) ?? null
  if (pathname.startsWith(MEDIA_IMAGE_PREFIX)) {
    const path = pathname.slice(MEDIA_IMAGE_PREFIX.length)
    const parts = path.split("/")
    return parts.length >= 2 && parts.every((p) => p !== "" && p !== "." && p !== "..") && !path.includes("\\") ? path : null
  }
  return null
}

/** The photo's own alt text, or `fallback` for a photo that is not in the map. */
export function imageAlt(url: string | null | undefined, fallback: string): string {
  const path = url ? storagePathOf(url) : null
  return (path && IMAGE_MAP[path]?.[1]) || fallback
}
