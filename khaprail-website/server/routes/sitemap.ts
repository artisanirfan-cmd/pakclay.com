import { getCategorySeo } from "../lib/category-seo.js"
import { createClient } from "@supabase/supabase-js"
import type { Request as ExpressRequest, Response as ExpressResponse } from "express"
import { sendFetchResponse } from "../lib/fetch-adapter.js"
import { getSiteUrl } from "../lib/site.js"
import { publicImageUrl } from "../../src/lib/seo/image-names.js"
import { getPopulatedCategoryIds } from "../../src/lib/category-membership.js"

// Express route handler for GET /sitemap.xml.
//
// Ported from the original Vercel Function at api/sitemap.ts, which was
// reachable at the real /sitemap.xml path via a vercel.json rewrite (that
// rewrite is gone now that vercel.json is gone — this route is mounted at
// /sitemap.xml directly in server/index.ts instead). Logic is unchanged.
//
// SEO batch B (2026-09-10, see 00-PROGRESS.md): generated live, at request
// time, from the real `categories`/`products`/`blog_posts` tables — not a
// static file baked in at build time. A static sitemap would go stale
// between deploys every time an admin adds a product/category/post via
// `/admin/*`, since nothing here redeploys on a database change, only on a
// git push. Uses the public anon/publishable key — every table read here
// already has a public-read RLS policy (same data `useCategories`/
// `useProducts`/`useBlogPosts` already expose to every visitor).

interface SitemapEntry {
  path: string
  lastmod?: string
  /** Stored photo URLs shown on the page, listed as <image:image> under their public address. */
  images?: (string | null | undefined)[]
}

// Every page's served HTML changed on this date (full text, photos on our own
// domain: 00-PROGRESS.md batches 64-65), so no <lastmod> is older than it. Move
// it forward only when all pages really change again: Google ignores dates that
// turn out to be untrue.
const ALL_PAGES_CHANGED = "2026-12-16"

const STATIC_ENTRIES: SitemapEntry[] = [
  { path: "/" },
  { path: "/about" },
  { path: "/categories" },
  { path: "/products" },
  { path: "/new-arrivals" },
  { path: "/best-sellers" },
  { path: "/videos" },
  { path: "/downloads" },
  { path: "/blog" },
  { path: "/contact" },
  { path: "/terms" },
]

function buildClient() {
  const url = process.env.VITE_SUPABASE_URL
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !publishableKey) return null
  return createClient(url, publishableKey)
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

function imageTags(images: SitemapEntry["images"]): string {
  const urls = new Set((images ?? []).filter((u): u is string => !!u).map(publicImageUrl))
  return [...urls]
    .map((u) => (u.startsWith("/") ? `${getSiteUrl()}${u}` : u))
    .map((u) => `<image:image><image:loc>${xmlEscape(u)}</image:loc></image:image>`)
    .join("")
}

function urlTag({ path, lastmod, images }: SitemapEntry): string {
  const loc = xmlEscape(`${getSiteUrl()}${path}`)
  const changed = lastmod && lastmod > ALL_PAGES_CHANGED ? lastmod : ALL_PAGES_CHANGED
  const lastmodTag = `<lastmod>${xmlEscape(changed)}</lastmod>`
  return `  <url><loc>${loc}</loc>${lastmodTag}${imageTags(images)}</url>`
}

async function buildSitemapXml(): Promise<string> {
  const entries: SitemapEntry[] = [...STATIC_ENTRIES]

  const client = buildClient()
  if (client) {
    const [{ data: categories }, { data: products }, { data: posts }, { data: videos }] = await Promise.all([
      client.from("categories").select("id, name, slug, parent_id, cover_image_url"),
      client.from("products").select("slug, created_at, category_id, cover_image_url, product_images ( image_url, sort_order )"),
      client.from("blog_posts").select("slug, published_at, cover_image_url").eq("status", "published"),
      client.from("videos").select("id").limit(1),
    ])

    // Keep the sitemap consistent with the pages' own robots signals: the
    // client marks /videos and product-less categories `noindex` (thin
    // "coming soon" pages), and a sitemap must not list noindex URLs. Each
    // check FAILS OPEN (lists the URL) if its query returned no data.
    if (videos && videos.length === 0) {
      const i = entries.findIndex((e) => e.path === "/videos")
      if (i !== -1) entries.splice(i, 1)
    }

    // A category is listed if it has at least one product under the merged
    // membership rule (use + material, plus its subtree) — the same rule the
    // category page uses (src/lib/category-membership.ts).
    const direct = new Map<string, number>()
    for (const p of products ?? []) if (p.category_id) direct.set(p.category_id, (direct.get(p.category_id) ?? 0) + 1)
    const populated = getPopulatedCategoryIds(
      (categories ?? []).map((c) => ({ id: c.id, name: c.name, parent_id: c.parent_id })),
      direct,
    )

    for (const c of categories ?? []) {
      if (products && !populated.has(c.id)) continue
      entries.push({ path: `/categories/${c.slug}`, lastmod: getCategorySeo(c.slug)?.version, images: [c.cover_image_url] })
    }
    for (const p of products ?? []) {
      const gallery = [...(p.product_images ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      entries.push({
        path: `/products/${p.slug}`,
        lastmod: p.created_at?.slice(0, 10),
        images: [p.cover_image_url, ...gallery.map((g) => g.image_url)],
      })
    }
    for (const post of posts ?? []) {
      entries.push({ path: `/blog/${post.slug}`, lastmod: post.published_at?.slice(0, 10), images: [post.cover_image_url] })
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    entries.map(urlTag).join("\n") +
    `\n</urlset>\n`
  )
}

async function handleSitemapFetch(): Promise<Response> {
  try {
    const xml = await buildSitemapXml()
    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
      },
    })
  } catch (err) {
    return Response.json({ error: "server_error", detail: (err as Error).message }, { status: 500 })
  }
}

export async function sitemapHandler(_req: ExpressRequest, res: ExpressResponse): Promise<void> {
  const fetchResponse = await handleSitemapFetch()
  await sendFetchResponse(fetchResponse, res)
}
