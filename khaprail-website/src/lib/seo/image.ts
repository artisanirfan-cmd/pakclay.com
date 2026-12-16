import { isSupabaseStorageUrl, transformStorageImage } from "@/lib/image-transform"
import { publicImageUrl } from "@/lib/seo/image-names"
import { SITE_URL } from "@/lib/site"

/** Absolute URL for a page image used in og:image / twitter:image / JSON-LD. */
export function absoluteUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`
}

/** A share-sized (1200 wide) version of a Supabase Storage photo; other URLs are made absolute unchanged. */
export function shareImage(url: string | null | undefined, height = 630): string | null {
  if (!url) return null
  if (isSupabaseStorageUrl(url)) {
    return absoluteUrl(transformStorageImage(url, { width: 1200, height, quality: 80, resize: "cover", exactPixels: true }))
  }
  return absoluteUrl(url)
}

/** The photo's own indexable address (no size in the path) for JSON-LD: the same URL as the page's <img src> and the sitemap. */
export function canonicalImage(url: string | null | undefined): string | null {
  return url ? absoluteUrl(publicImageUrl(url)) : null
}
