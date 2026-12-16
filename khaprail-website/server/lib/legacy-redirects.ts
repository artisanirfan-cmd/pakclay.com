import { readdirSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { NextFunction, Request, Response } from "express"
import { getSiteUrl } from "./site.js"

// Redirects from the WooCommerce shop that ran on www.pakclay.com until
// 2026-09-18 (00-PROGRESS.md batch 65). Google still knows ~32,000 of its URLs:
//
//   /product/<slug>/            /shop/            /tiles-collection/<group>/<slug>/
//   /category/<group>/<slug>/   /tag/<slug>/      /<product words>[-in]-<city>/
//
// Each goes straight (ONE 301, whatever the host or trailing slash) to the
// closest page of the new site. An old address with no real equivalent gets 410
// Gone: sending everything to the homepage would only create "soft 404s".
//
// Only addresses the new site does not use are looked at, so a live page can
// never be redirected away. To add a case: EXACT for one address, RULES for a
// family (first match wins, so specific rules come first).

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

/** First path segment of everything the new site serves itself. */
const NEW_SITE = new Set([
  "", "about", "admin", "api", "assets", "best-sellers", "blog", "categories", "contact", "downloads", "fonts", "health",
  "images", "new-arrivals", "products", "search", "videos",
])
/** First segment of the old shop's own URL structure: no match inside these means 410, not 404. */
const OLD_STRUCTURE = new Set([
  "product", "product-category", "product-tag", "tiles-collection", "category", "tag", "author", "shop", "cart", "checkout",
  "my-account", "wishlist", "compare", "feed", "comments", "page", "wp-content", "wp-includes", "wp-json", "wp-admin",
  "portfolio", "portfolio-category", "brand",
])

const EXACT: Record<string, string> = {
  "shop": "/products",
  "product": "/products",
  "products-2": "/products",
  "tiles-collection": "/categories",
  "product-category": "/categories",
  "home": "/",
  "about-us": "/about",
  "contact-us": "/contact",
  "blogs": "/blog",
  "our-blog": "/blog",
  "news": "/blog",
  "gallery": "/products",
  "faq": "/blog/25-questions-about-khaprail-tiles-in-pakistan-answered",
  "faqs": "/blog/25-questions-about-khaprail-tiles-in-pakistan-answered",
  "product/flat-tiles-12x4": "/categories/khaprail-tiles",
  "clay-roof-tiles-types": "/blog/khaprail-tile-in-pakistan-the-complete-guide-to-clay-roof-tiles",
  "terracotta-jali-price": "/blog/terracotta-jali-in-pakistan-designs-uses-and-ordering-guide",
  "product/spanish-khaprail-tiles": "/products/spanish-natural-red-khaprail-tiles",
  "product/french-khaprail-tiles": "/products/french-natural-red-khaprail-tiles",
  "product/gutka-tile": "/products/terracotta-red-brick-gutka-tiles",
  "product/gutka-tiles": "/products/terracotta-red-brick-gutka-tiles",
  "red-gutka-tile": "/products/terracotta-red-brick-gutka-tiles",
}

// City guides that exist on the new blog.
const KHAPRAIL_CITY: Record<string, string> = {
  lahore: "best-khaprail-tiles-in-lahore-2026-buyers-guide",
  karachi: "best-khaprail-tiles-in-karachi-humidity-heat-and-what-lasts",
  islamabad: "best-khaprail-tiles-in-islamabad-a-buyers-guide-for-rain-and-cold",
  rawalpindi: "khaprail-tiles-in-rawalpindi-types-sizes-and-supply",
  faisalabad: "khaprail-tiles-in-faisalabad-choosing-for-hot-dry-summers",
  multan: "khaprail-tiles-in-multan-traditional-roofing-for-extreme-heat",
  gujranwala: "khaprail-tiles-in-gujranwala-and-sialkot-a-buyers-guide",
  sialkot: "khaprail-tiles-in-sialkot-types-climate-fit-and-how-to-order",
  quetta: "khaprail-tiles-in-quetta-types-climate-fit-and-how-to-order",
  gujrat: "khaprail-tiles-in-gujrat-types-climate-fit-and-how-to-order",
  hyderabad: "khaprail-tiles-in-hyderabad-types-climate-fit-and-how-to-order",
  sargodha: "khaprail-tiles-in-sargodha-types-climate-fit-and-how-to-order",
  bahawalpur: "khaprail-tiles-in-bahawalpur-types-climate-fit-and-how-to-order",
}
const KHAPRAIL_PRICE_CITY: Record<string, string> = {
  lahore: "khaprail-tiles-price-in-lahore-what-sets-the-rate-and-how-to-get-a-quote",
  karachi: "khaprail-tiles-price-in-karachi-what-sets-the-rate-and-how-to-get-a-quote",
  islamabad: "khaprail-tiles-price-in-islamabad-what-sets-the-rate-and-how-to-get-a-quote",
  faisalabad: "khaprail-tiles-price-in-faisalabad-what-sets-the-rate-and-how-to-get-a-quote",
  peshawar: "khaprail-tiles-price-in-peshawar-what-sets-the-rate-and-how-to-get-a-quote",
  multan: "khaprail-tiles-price-in-multan-rate-factors-and-how-to-quote",
}

// Things the catalogue does not have (seo/ catalogue gaps): no honest target.
const NOT_OFFERED = /\b(terrazzo|chips?|refractory|fire bricks?|fire clay|porcelain|hala|blue pottery|pots?|planters?|vinyl|wooden|carpet|sanitary)\b/

/** [words that must appear, target]. First match wins. Tested against the last path segment with "-" as spaces. */
const RULES: [RegExp, string][] = [
  [/\bacid\b|\bchemical\b|\bindustrial\b/, "/products/industrial-acid-proof-tiles"],
  [/\b(swimming|pool)\b/, "/categories/swimming-pool-tiles"],
  [/\b(cement|concrete) (jali|jaali)\b/, "/products/cement-jali-tiles"],
  [/\b(jali|jaali|jalli|breeze block|screen block|lattice)\b/, "/categories/terracotta-jali"],
  [/\bgrass\b/, "/products/grass-grid-pavers-tiles"],
  [/\bgutka\b.*\bprice\b|\bprice\b.*\bgutka\b/, "/blog/gutka-tiles-price-in-pakistan-how-rates-are-set"],
  [/\bgutka\b/, "/blog/gutka-tiles-in-lahore-sizes-uses-and-how-to-choose"],
  [/\botti\b/, "/categories/otti-tiles"],
  [/\b(tuff|tuf)\b/, "/blog/tuff-tiles-explained-interlocking-paver-tiles-and-alternatives"],
  [/\b(pavers?|paving|interlocking)\b/, "/categories/pavers-tiles"],
  [/\bmultani\b/, "/blog/multani-tiles-price-in-pakistan-types-and-rate-factors"],
  [/\b(khaprail|khaprel|khaparail|khaprial|murlee|murli|disco|barrel)\b/, "/categories/khaprail-tiles"],
  [/\bspanish\b|\bfrench\b/, "/categories/khaprail-tiles"],
  [/\broof|\broofing\b/, "/categories/roof-tiles"],
  [/\b(moroccan|mosaic)\b/, "/categories/mosaic-tiles"],
  [/\bceramic\b/, "/categories/mosaic-tiles"],
  [/\btravertine\b/, "/blog/travertine-tiles-in-pakistan-stone-marble-look-and-alternatives"],
  [/\bmarble\b/, "/categories/outdoor-wall-tiles-marble"],
  [/\bgranite\b/, "/categories/outdoor-wall-tiles-granite"],
  [/\b(stone|chakwal|sandstone|cladding)\b/, "/categories/stone-tiles"],
  [/\b(boundary|front|elevation|exterior|outdoor) .*wall|\bwall .*(boundary|front|elevation|exterior|outdoor)\b|\belevation\b/, "/categories/outdoor-wall-tiles"],
  [/\bkitchen\b.*\bfloor\b/, "/categories/kitchen-floor-tiles"],
  [/\bkitchen\b/, "/categories/kitchen-tiles"],
  [/\b(bathroom|washroom)\b.*\bfloor\b/, "/categories/bathroom-floor-tiles"],
  [/\b(bathroom|washroom)\b/, "/categories/bathroom-tiles"],
  [/\bliving\b.*\bfloor\b/, "/categories/living-room-floor-tiles"],
  [/\bliving\b|\blounge\b/, "/categories/living-room-wall-tiles"],
  [/\b(driveway|garage)\b/, "/blog/driveway-tiles-in-pakistan-pavers-grass-grid-and-stone-options"],
  [/\bporch\b/, "/blog/porch-tiles-in-pakistan-designs-that-handle-sun-and-rain"],
  [/\bterra ?cotta\b.*\bfloor\b|\bfloor\b.*\bterra ?cotta\b/, "/categories/terracotta-floor-tiles"],
  [/\bterra ?cotta\b.*\bwall\b|\bwall\b.*\bterra ?cotta\b/, "/categories/terracotta-wall-tiles"],
  [/\bterra ?cotta\b|\bhandmade\b/, "/categories/terracotta-tiles"],
  [/\bbricks?\b/, "/categories/brick-tiles"],
  [/\b(cement|concrete)\b.*\bwall\b/, "/categories/concrete-wall-tiles"],
  [/\b(cement|concrete)\b/, "/categories/concrete-floor-tiles"],
  [/\bclay\b/, "/categories/clay-tiles"],
  [/\boutdoor\b|\bcourtyard\b|\bgarden\b|\bterrace\b/, "/categories/outdoor-tiles"],
  [/\bfloor(ing)?\b/, "/categories/floor-tiles"],
  [/\bwalls?\b/, "/categories/wall-tiles"],
]

let productSlugs: Set<string> | null = null
/** Products of the live catalogue (every one has an SEO pack file). */
function knownProducts(): Set<string> {
  if (!productSlugs) {
    try {
      productSlugs = new Set(
        readdirSync(path.join(ROOT, "content/products/seo")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)),
      )
    } catch {
      productSlugs = new Set()
    }
  }
  return productSlugs
}

export type LegacyResult = { to: string } | "gone" | null

/** Where an old-shop pathname should go; null = not an old-shop address, leave it alone. */
export function resolveLegacy(rawPathname: string): LegacyResult {
  let segments = rawPathname.toLowerCase().split("/").filter(Boolean)
  const first = segments[0] ?? ""
  if (NEW_SITE.has(first)) return null
  // Old pagination and feeds: /shop/page/3, /tag/x/feed -> the page itself.
  const feed = segments[segments.length - 1] === "feed"
  if (feed) segments = segments.slice(0, -1)
  const p = segments.indexOf("page")
  if (p > 0) segments = segments.slice(0, p)
  const isOld = OLD_STRUCTURE.has(first)
  if (feed && !isOld && segments.length === 0) return "gone"
  if (/^wp-/.test(first) || first === "xmlrpc.php") return "gone"

  const last = segments[segments.length - 1] ?? ""
  // Anything with a file extension is not an old page (verification files, icons, probes).
  if (/\.[a-z0-9]{2,5}$/.test(last)) return isOld ? "gone" : null

  const exact = EXACT[segments.join("/")]
  if (exact) return { to: exact }
  if (!isOld && segments.length > 1) return null
  if (["cart", "checkout", "my-account", "wishlist", "compare", "author", "comments", "page", "feed"].includes(first)) return "gone"

  if (first === "product" && knownProducts().has(last)) return { to: `/products/${last}` }

  const words = last.replace(/[^a-z0-9]+/g, " ").trim()
  if (NOT_OFFERED.test(words)) return "gone"
  if (/\bkhap[a-z]+\b/.test(words) && first !== "product") {
    const price = /\b(price|rate|cost)\b/.test(words)
    const city = Object.keys(price ? { ...KHAPRAIL_CITY, ...KHAPRAIL_PRICE_CITY } : KHAPRAIL_CITY).find((c) => words.includes(c))
    if (city) return { to: `/blog/${(price && KHAPRAIL_PRICE_CITY[city]) || KHAPRAIL_CITY[city]}` }
    if (price) return { to: "/blog/khaprail-tiles-price-in-pakistan-what-decides-the-rate" }
  }
  for (const [re, to] of RULES) if (re.test(words)) return { to }
  return isOld ? "gone" : null
}

/** Registered BEFORE the canonical-host redirect, so www + slash + old path is one hop, not three. */
export function legacyRedirectMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method !== "GET" && req.method !== "HEAD") return next()
  let pathname: string
  try {
    pathname = decodeURIComponent(req.path)
  } catch {
    return next()
  }
  const result = resolveLegacy(pathname)
  if (!result) return next()
  if (result === "gone") {
    res
      .status(410)
      .set("X-Robots-Tag", "noindex")
      .set("Cache-Control", "public, max-age=3600")
      .type("html")
      .send(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page removed | PAKCLAY.COM</title></head><body style="font-family:system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 1.25rem;line-height:1.6"><h1>This page has been removed</h1><p>Our website has changed and this page no longer exists.</p><p><a href="/products">See all tiles</a> · <a href="/categories">Browse categories</a> · <a href="/contact">Contact us</a></p></body></html>`,
      )
    return
  }
  res.redirect(301, `${getSiteUrl()}${result.to}`)
}
