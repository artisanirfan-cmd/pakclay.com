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
//
// Pure functions, shared by the client and the Express server.

export const PRODUCT_IMAGE_PREFIX = "/images/products/"
export const MEDIA_IMAGE_PREFIX = "/images/media/"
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
