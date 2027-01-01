import { Fragment, createElement as h, type ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { CHECKLIST, GUIDE_INTRO, GUIDE_TITLE, HOME_FAQS, SIZES, WHERE_WORKS } from "../../src/lib/home-guide-content.js"
import { BRAND_INTRO, DIFFERENCE, HERITAGE, HOW_IT_WORKS, OUR_VALUES, RANGES } from "../../src/lib/about-content.js"
import { getMergedCategoryIds } from "../../src/lib/category-membership.js"
import { CONTACT_EMAIL, CONTACT_HOURS, CONTACT_LOCATIONS, CONTACT_PHONES } from "../../src/lib/contact-info.js"
import { ABOUT_LINK, LEGAL_LINKS, NAV_LINKS } from "../../src/lib/nav-links.js"
import { TERMS_INTRO, TERMS_SECTIONS, TERMS_UPDATED } from "../../src/lib/terms-content.js"
import { siteJsonLd } from "./org-jsonld.js"
import { imageAlt, publicImageUrl, sizedImageUrl } from "../../src/lib/seo/image-names.js"
import { getCategorySeo } from "./category-seo.js"
import { getSiteUrl } from "./site.js"

// The readable content of a page, rendered on the server (00-PROGRESS.md batch 65).
//
// The hosting build cannot run the Chromium prerender, so every page used to
// leave the server with a <head> and an empty <body>: Google had to run the
// JavaScript to see any text, and crawlers that do not run it saw none. This
// builds the same text, links, photos and structured data the React page shows,
// from the same Supabase rows. Keep it in step with the page components: the
// rule is SAME CONTENT, simpler markup - never text a visitor would not see.
//
// It is placed in <div id="server-content"> over #root; src/main.tsx removes it
// as soon as the app has rendered the page (so there is no blank screen first,
// and if JavaScript fails the visitor still has the page).
//
// Everything fails open: no data -> null -> the plain shell, as before.

type El = ReactNode
interface Img {
  image_url: string
  sort_order: number | null
}
interface ProductLite {
  slug: string
  name: string
  size: string | null
  category_id: string | null
  cover_image_url: string | null
  created_at: string
}
interface Category {
  id: string
  name: string
  slug: string
  parent_id: string | null
  sort_order: number | null
  cover_image_url: string | null
}
interface PostLite {
  slug: string
  title: string
  excerpt: string | null
}

const TTL_MS = 10 * 60 * 1000
const MAX_PAGES = 600

async function rest<T>(query: string): Promise<T[] | null> {
  const base = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!base || !key) return null
  try {
    const res = await fetch(`${base}/rest/v1/${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return null
    const rows = (await res.json()) as unknown
    return Array.isArray(rows) ? (rows as T[]) : null
  } catch {
    return null
  }
}

/** One shared copy of a query result for TTL_MS; failures are not kept. */
function cached<T>(load: () => Promise<T | null>): () => Promise<T | null> {
  let value: T | null = null
  let expires = 0
  let pending: Promise<T | null> | null = null
  return () => {
    if (value !== null && expires > Date.now()) return Promise.resolve(value)
    pending ??= load()
      .then((v) => {
        if (v !== null) {
          value = v
          expires = Date.now() + TTL_MS
        }
        return v
      })
      .finally(() => {
        pending = null
      })
    return pending
  }
}

const getCategories = cached(() =>
  rest<Category>("categories?select=id,name,slug,parent_id,sort_order,cover_image_url&order=sort_order.asc"),
)
const getProducts = cached(() =>
  rest<ProductLite>("products?select=slug,name,size,category_id,cover_image_url,created_at&order=created_at.desc"),
)
const getPosts = cached(() =>
  rest<PostLite>("blog_posts?select=slug,title,excerpt&status=eq.published&order=published_at.desc"),
)

// ---------------------------------------------------------------- text helpers

const PLACEHOLDER = /needs a full description|imported from real product photography|lorem ipsum/i
const real = (t: string | null | undefined): string => (t && !PLACEHOLDER.test(t) ? t : "")

/** Same plain-text view of Markdown as src/lib/markdown.ts, for one-line fields. */
function plain(t: string | null | undefined): string {
  return real(t)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/(\*\*|__|\*|`)/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

const isHttp = (url: string) => /^https?:\/\//i.test(url)
const HEAD = "font-heading font-bold"
const LINK = "font-medium text-primary underline underline-offset-4"

function a(href: string, text: El, className = LINK): El {
  return h("a", isHttp(href) ? { href, className, target: "_blank", rel: "noopener noreferrer" } : { href, className }, text)
}

function markdown(source: string): El {
  return h(
    "div",
    { className: "space-y-4 text-lg leading-relaxed text-foreground/85" },
    h(
      ReactMarkdown,
      {
        remarkPlugins: [remarkGfm],
        components: {
          h1: ({ children }) => h("h2", { className: `${HEAD} mt-6 text-3xl` }, children),
          h2: ({ children }) => h("h2", { className: `${HEAD} mt-6 text-3xl` }, children),
          h3: ({ children }) => h("h3", { className: `${HEAD} mt-6 text-2xl` }, children),
          ul: ({ children }) => h("ul", { className: "list-disc space-y-2 pl-6" }, children),
          ol: ({ children }) => h("ol", { className: "list-decimal space-y-2 pl-6" }, children),
          a: ({ href, children }) => a(href ?? "#", children),
          img: ({ src, alt }) =>
            typeof src === "string"
              ? h("img", { src: publicImageUrl(src), alt: alt ?? "", loading: "lazy", className: "my-2 block h-auto w-full rounded-xl" })
              : null,
          table: ({ children }) => h("div", { className: "overflow-x-auto" }, h("table", { className: "w-full border-collapse text-sm" }, children)),
        },
      },
      source,
    ),
  )
}

function photo(url: string, alt: string, width: number, height: number, className: string, eager = false): El {
  const pub = publicImageUrl(url)
  const webp = sizedImageUrl(pub, { width: width * 2, height: height * 2, quality: 75, resize: "cover", webp: true })
  return h(
    "picture",
    { className: "contents" },
    pub.startsWith("/images/") ? h("source", { srcSet: webp, type: "image/webp" }) : null,
    h("img", { src: pub, alt, width, height, className, loading: eager ? "eager" : "lazy" }),
  )
}

function jsonLd(data: unknown): El {
  return h("script", {
    type: "application/ld+json",
    dangerouslySetInnerHTML: { __html: JSON.stringify(data).replace(/</g, "\\u003c") },
  })
}

interface Crumb {
  name: string
  path: string
}

function breadcrumbs(crumbs: Crumb[]): El {
  return h(
    Fragment,
    null,
    jsonLd({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${getSiteUrl()}${c.path}` })),
    }),
    h(
      "nav",
      { "aria-label": "Breadcrumb", className: "flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground" },
      crumbs.map((c, i) =>
        h(
          "span",
          { key: c.path, className: "flex items-center gap-1.5" },
          i > 0 ? h("span", { "aria-hidden": true }, "/") : null,
          i < crumbs.length - 1 ? a(c.path, c.name, "hover:text-foreground hover:underline") : h("span", { className: "text-foreground" }, c.name),
        ),
      ),
    ),
  )
}

function faqBlock(faqs: { q: string; a: string }[], heading: string): El {
  if (faqs.length === 0) return null
  return h(
    "section",
    { className: "mt-12" },
    jsonLd({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: plain(f.q), acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })),
    }),
    h("h2", { className: `${HEAD} text-3xl` }, heading),
    faqs.map((f) =>
      h(
        "div",
        { key: f.q, className: "border-b border-border py-5" },
        h("h3", { className: "text-lg font-semibold" }, plain(f.q)),
        h("p", { className: "mt-2 text-base leading-relaxed text-foreground/85" }, plain(f.a)),
      ),
    ),
  )
}

function productGrid(products: ProductLite[], heading: string): El {
  if (products.length === 0) return null
  return h(
    "section",
    { className: "mt-8" },
    h("h2", { className: `${HEAD} mb-6 text-2xl` }, heading),
    h(
      "div",
      { className: "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4" },
      products.map((p) =>
        h(
          "a",
          { key: p.slug, href: `/products/${p.slug}`, className: "overflow-hidden rounded-xl border border-border" },
          h(
            "div",
            { className: "aspect-square w-full overflow-hidden bg-white" },
            p.cover_image_url ? photo(p.cover_image_url, imageAlt(p.cover_image_url, p.name), 320, 320, "h-full w-full object-cover") : null,
          ),
          h("h3", { className: "px-4 pt-3 text-base font-medium" }, p.name),
          h("p", { className: "px-4 pb-4 text-sm text-muted-foreground" }, p.size ?? ""),
        ),
      ),
    ),
  )
}

function centeredTitle(title: string, text: string): El {
  return h(
    "div",
    { className: "mb-10 text-center" },
    h("h1", { className: "font-heading text-6xl font-semibold sm:text-7xl" }, title),
    h("p", { className: "mt-2 text-muted-foreground" }, text),
  )
}

const page = (...children: El[]): El => h("main", { className: "mx-auto w-full max-w-7xl px-4 py-16 sm:px-6" }, ...children)

// ---------------------------------------------------------------- pages

function ancestorsOf(categories: Category[], id: string | null): Category[] {
  const out: Category[] = []
  let cur = categories.find((c) => c.id === id)
  while (cur && !out.includes(cur)) {
    out.unshift(cur)
    const parent = cur.parent_id
    cur = parent ? categories.find((c) => c.id === parent) : undefined
  }
  return out
}

interface ProductRow extends ProductLite {
  id: string
  description: string | null
  thickness: string | null
  finish: string | null
  country_of_origin: string | null
  brand: string | null
  manufacturer: string | null
  sku: string | null
  price: number | null
  ai_summary: string | null
  faqs?: { q?: string; a?: string }[] | null
  image_alt?: string | null
  product_images: Img[] | null
  product_attributes: { attribute_type: string; value: string }[] | null
}

async function productPage(slug: string): Promise<El | null> {
  const base =
    "id,slug,name,size,thickness,finish,country_of_origin,brand,manufacturer,sku,price,description,ai_summary,category_id,cover_image_url,created_at," +
    "product_images(image_url,sort_order),product_attributes(attribute_type,value)"
  const filter = `&slug=eq.${encodeURIComponent(slug)}&limit=1`
  const [rows, categories, products] = await Promise.all([
    // Without the SEO columns (before the 2026-11-27 migration) the first query errors.
    rest<ProductRow>(`products?select=${base},faqs,image_alt${filter}`).then((r) => r ?? rest<ProductRow>(`products?select=${base}${filter}`)),
    getCategories(),
    getProducts(),
  ])
  const p = rows?.[0]
  if (!p) return null

  const trail = ancestorsOf(categories ?? [], p.category_id)
  const gallery = [...(p.product_images ?? [])].sort((x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0)).map((i) => i.image_url)
  const images = [...new Set([p.cover_image_url, ...gallery].filter((u): u is string => !!u))]
  const altOf = (url: string, i: number) => imageAlt(url, i === 0 ? p.image_alt || p.name : `${p.name}, photo ${i + 1}`)
  const faqs = (Array.isArray(p.faqs) ? p.faqs : []).flatMap((f) => (f?.q && f?.a ? [{ q: f.q, a: f.a }] : []))
  const category = trail[trail.length - 1]
  const specs = (
    [
      ["Size", p.size],
      ["Thickness", p.thickness],
      ["Finish", p.finish],
      ...(p.product_attributes ?? []).map((x): [string, string] => [x.attribute_type, x.value]),
      ["Brand", p.brand],
      ["Category", category?.name ?? null],
      ["Manufacturer", p.manufacturer],
      ["Country of Origin", p.country_of_origin],
    ] as [string, string | null][]
  ).filter((s): s is [string, string] => !!s[1])
  const description = real(p.description)
  const url = `${getSiteUrl()}/products/${p.slug}`
  const similar = (products ?? []).filter((x) => x.category_id === p.category_id && x.slug !== p.slug).slice(0, 8)

  return h(
    Fragment,
    null,
    images.length > 0
      ? jsonLd({
          "@context": "https://schema.org",
          "@type": "Product",
          "@id": `${url}#product`,
          name: p.name,
          url,
          image: images.map((u) => {
            const pub = publicImageUrl(u)
            return pub.startsWith("/") ? `${getSiteUrl()}${pub}` : pub
          }),
          description: (plain(description) || p.name).slice(0, 500),
          sku: p.sku || undefined,
          category: category?.name,
          brand: p.brand ? { "@type": "Brand", name: p.brand } : undefined,
          manufacturer: p.manufacturer ? { "@type": "Organization", name: p.manufacturer } : undefined,
          offers: p.price != null ? { "@type": "Offer", url, price: p.price, priceCurrency: "PKR" } : undefined,
        })
      : null,
    h(
      "main",
      null,
      h(
        "section",
        { className: "grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" },
        h(
          "div",
          { className: "min-w-0 bg-muted px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-14" },
          images[0]
            ? h(
                "div",
                { className: "aspect-[4/3] w-full overflow-hidden rounded-2xl lg:aspect-[5/4]" },
                photo(images[0], altOf(images[0], 0), 550, 550, "h-full w-full object-cover", true),
              )
            : null,
          images.length > 1
            ? h(
                "div",
                { className: "mt-3 flex gap-2 overflow-x-auto pb-1" },
                images.map((u, i) =>
                  h("div", { key: u, className: "size-16 shrink-0 overflow-hidden rounded-xl sm:size-20" }, photo(u, altOf(u, i), 80, 80, "h-full w-full object-cover")),
                ),
              )
            : null,
        ),
        h(
          "div",
          { className: "flex flex-col justify-center gap-6 bg-panel-navy px-4 py-10 sm:px-10 lg:px-14 lg:py-16" },
          breadcrumbs([
            { name: "Home", path: "/" },
            ...trail.map((c) => ({ name: c.name, path: `/categories/${c.slug}` })),
            { name: p.name, path: `/products/${p.slug}` },
          ]),
          h("h1", { className: "font-heading text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl" }, p.name),
          p.price != null ? h("p", { className: "font-heading text-3xl font-semibold text-price" }, `PKR ${p.price.toLocaleString("en-US")}`) : null,
          p.ai_summary ? h("p", { className: "text-lg leading-relaxed" }, `Quick summary (AI-generated): ${plain(p.ai_summary)}`) : null,
          h("p", { className: "text-sm text-foreground/75" }, "Clay tile maker since 1982 · Showrooms in Lahore & Islamabad · Free samples on WhatsApp"),
        ),
      ),
      h(
        "div",
        { className: "mx-auto w-full max-w-6xl px-4 py-14 sm:px-6" },
        description ? markdown(description) : null,
        specs.length > 0
          ? h(
              "section",
              { className: "mt-12" },
              h("h2", { className: `${HEAD} mb-4 text-3xl` }, "Specification"),
              h(
                "table",
                { className: "w-full border-collapse text-sm" },
                h(
                  "tbody",
                  null,
                  specs.map(([k, v], i) =>
                    h(
                      "tr",
                      { key: i, className: "border-b border-border" },
                      h("th", { scope: "row", className: "py-2 pr-4 text-left font-medium text-muted-foreground" }, k),
                      h("td", { className: "py-2" }, v),
                    ),
                  ),
                ),
              ),
            )
          : null,
        faqBlock(faqs, "Questions buyers ask"),
        productGrid(similar, "Similar Products"),
      ),
    ),
  )
}

async function categoryPage(slug: string): Promise<El | null> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()])
  const category = categories?.find((c) => c.slug === slug)
  if (!categories || !category || !products) return null
  const counts = new Map<string, number>()
  for (const p of products) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1)
  const populated = (id: string) => getMergedCategoryIds(categories, id, counts).some((x) => (counts.get(x) ?? 0) > 0)
  const ids = new Set(getMergedCategoryIds(categories, category.id, counts))
  const list = products.filter((p) => p.category_id && ids.has(p.category_id))
  const children = categories.filter((c) => c.parent_id === category.id && populated(c.id))
  const trail = ancestorsOf(categories, category.id)
  const seo = getCategorySeo(category.slug)
  return h(
    "main",
    null,
    h(
      "section",
      { className: "bg-panel-navy" },
      h(
        "div",
        { className: "mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-10 sm:px-6 lg:py-14" },
        breadcrumbs([{ name: "Home", path: "/" }, ...trail.map((c) => ({ name: c.name, path: `/categories/${c.slug}` }))]),
        h("h1", { className: "font-heading text-4xl font-bold tracking-tight sm:text-5xl" }, category.name),
        seo ? h("p", { className: "max-w-3xl text-lg leading-relaxed text-foreground/85" }, seo.intro) : null,
        children.length > 0
          ? h(
              "div",
              { className: "flex flex-wrap items-center gap-2 pt-2" },
              h("span", { className: "mr-1 text-sm text-muted-foreground" }, "Sub-categories:"),
              children.map((c) =>
                h(
                  "a",
                  { key: c.id, href: `/categories/${c.slug}`, className: "rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground" },
                  c.name,
                ),
              ),
            )
          : null,
      ),
    ),
    h("div", { className: "mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14" }, productGrid(list, "Tile products in this category")),
    seo
      ? h(
          "div",
          { className: "mx-auto w-full max-w-4xl px-4 pb-16 sm:px-6" },
          markdown(seo.description),
          faqBlock(seo.faqs, "Questions buyers ask"),
        )
      : null,
  )
}

interface PostRow extends PostLite {
  content: string | null
  answer_box: string | null
  author: string | null
  read_time_minutes: number | null
  published_at: string | null
  category: string | null
  meta_description: string | null
  cover_image_url: string | null
  blog_faqs: { question: string; answer: string; sort_order: number | null }[] | null
}

async function blogPage(slug: string): Promise<El | null> {
  const rows = await rest<PostRow>(
    "blog_posts?select=slug,title,excerpt,content,answer_box,author,read_time_minutes,published_at,category,meta_description,cover_image_url," +
      `blog_faqs(question,answer,sort_order)&status=eq.published&slug=eq.${encodeURIComponent(slug)}&limit=1`,
  )
  const post = rows?.[0]
  if (!post) return null
  const url = `${getSiteUrl()}/blog/${post.slug}`
  const cover = post.cover_image_url
  const publisher = { "@type": "Organization", name: "PAKCLAY.COM", url: getSiteUrl() }
  const coverUrl = cover ? publicImageUrl(cover) : null
  const faqs = [...(post.blog_faqs ?? [])]
    .sort((x, y) => (x.sort_order ?? 0) - (y.sort_order ?? 0))
    .map((f) => ({ q: f.question, a: f.answer }))
  return h(
    "main",
    { className: "mx-auto w-full max-w-2xl px-4 py-16 sm:px-6" },
    jsonLd({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      url,
      headline: plain(post.title).slice(0, 110),
      description: plain(post.meta_description) || plain(post.excerpt) || undefined,
      image: coverUrl ? [coverUrl.startsWith("/") ? `${getSiteUrl()}${coverUrl}` : coverUrl] : undefined,
      datePublished: post.published_at || undefined,
      dateModified: post.published_at || undefined,
      author: post.author ? { "@type": "Person", name: post.author } : publisher,
      publisher,
      inLanguage: "en",
    }),
    cover
      ? h(
          "div",
          { className: "mb-8 aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted" },
          photo(cover, imageAlt(cover, post.title), 672, 378, "h-full w-full object-cover", true),
        )
      : null,
    h("h1", { className: "font-heading text-6xl font-semibold sm:text-7xl" }, post.title),
    h(
      "p",
      { className: "mt-2 text-sm text-muted-foreground" },
      [post.author, post.read_time_minutes ? `${post.read_time_minutes} min read` : null].filter(Boolean).join(" · "),
    ),
    post.answer_box
      ? h("div", { className: "mt-6 mb-8 rounded-xl border border-primary/20 bg-primary/5 p-5" }, h("p", null, plain(post.answer_box)))
      : null,
    post.content ? markdown(post.content) : null,
    faqBlock(faqs, "Frequently Asked Questions"),
  )
}

function categoryLinks(categories: Category[], heading: string): El {
  return h(
    "section",
    { className: "mt-8" },
    h("h2", { className: `${HEAD} mb-6 text-2xl` }, heading),
    h(
      "ul",
      { className: "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5" },
      categories.map((c) =>
        h(
          "li",
          { key: c.id },
          a(
            `/categories/${c.slug}`,
            h(
              Fragment,
              null,
              c.cover_image_url
                ? h(
                    "span",
                    { className: "block aspect-[16/10] w-full overflow-hidden rounded-md" },
                    photo(c.cover_image_url, `${c.name} by Pak Clay`, 320, 200, "h-full w-full object-cover"),
                  )
                : null,
              h("span", { className: "mt-2 block text-center font-medium" }, c.name),
            ),
            "block text-foreground",
          ),
        ),
      ),
    ),
  )
}

async function populatedRoots(): Promise<Category[] | null> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()])
  if (!categories || !products) return null
  const counts = new Map<string, number>()
  for (const p of products) if (p.category_id) counts.set(p.category_id, (counts.get(p.category_id) ?? 0) + 1)
  return categories.filter(
    (c) => !c.parent_id && getMergedCategoryIds(categories, c.id, counts).some((x) => (counts.get(x) ?? 0) > 0),
  )
}


async function staticPage(pathname: string): Promise<El | null> {
  switch (pathname) {
    case "/": {
      const roots = await populatedRoots()
      return h(
        "main",
        null,
        h(
          "section",
          { className: "bg-hero" },
          h(
            "div",
            { className: "mx-auto flex w-full max-w-7xl flex-col items-center gap-4 px-4 py-14 text-center sm:px-6 lg:items-start lg:py-20 lg:text-left" },
            h("span", { className: "rounded-full bg-hero-foreground/90 px-4 py-1 text-sm font-medium text-hero" }, "Est. 1982 · Lahore, Pakistan"),
            h(
              "h1",
              { className: "max-w-4xl font-heading text-5xl font-semibold leading-[1.1] text-hero-foreground sm:text-6xl lg:text-7xl" },
              "Clay & Terracotta Tiles, Made in Lahore Since 1982",
            ),
            h(
              "p",
              { className: "max-w-xl text-lg text-hero-foreground/85" },
              BRAND_INTRO,
            ),
          ),
        ),
        h(
          "div",
          { className: "mx-auto w-full max-w-7xl px-4 py-10 sm:px-6" },
          roots ? categoryLinks(roots, "Featured Categories") : null,
          h(
            "section",
            { className: "mt-12 max-w-4xl" },
            h("h2", { className: `${HEAD} mb-4 text-3xl` }, GUIDE_TITLE),
            h("p", { className: "text-lg" }, GUIDE_INTRO),
            ...[WHERE_WORKS, SIZES].flatMap((t) => [
              h("h3", { key: t.heading, className: "mt-8 text-2xl font-semibold" }, t.heading),
              h(
                "ul",
                { key: t.heading + "-rows", className: "mt-3 list-disc pl-6" },
                ...t.rows.map((r) => h("li", { key: r[0] }, h("strong", null, r[0] + ": "), r[1])),
              ),
            ]),
            h("h3", { className: "mt-8 text-2xl font-semibold" }, CHECKLIST.heading),
            h("ol", { className: "mt-3 list-decimal pl-6" }, ...CHECKLIST.items.map((i) => h("li", { key: i }, i))),
            faqBlock(HOME_FAQS, "Tiles in Pakistan: your questions answered"),
          ),
          ...siteJsonLd().map((d, i) => h(Fragment, { key: `ld-${i}` }, jsonLd(d))),
          h(
            "section",
            { className: "mt-12 max-w-3xl" },
            h("h2", { className: `${HEAD} mb-4 text-2xl` }, "Contact Pak Clay"),
            h("p", null, "Email: ", a(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL)),
            CONTACT_PHONES.map((x) => h("p", { key: x.href }, "Phone: ", a(x.href, x.display))),
            h("p", null, "WhatsApp: ", a("https://wa.me/923004617715", CONTACT_PHONES[0].display)),
            CONTACT_LOCATIONS.map((x) => h("p", { key: x.label }, h("strong", null, x.label + ": "), x.address)),
          ),
          h(
            "section",
            { className: "mt-12 max-w-3xl" },
            h("h2", { className: `${HEAD} mb-4 text-2xl` }, "Est. 1982 — Made in Lahore, Sold Direct"),
            h("p", { className: "text-lg" }, HERITAGE),
            a("/about", "Learn Our Story"),
          ),
        ),
      )
    }
    case "/about":
      return page(
        h("h1", { className: "text-center font-heading text-6xl font-semibold sm:text-7xl" }, "About Pak Clay"),
        h(
          "div",
          { className: "mx-auto flex max-w-3xl flex-col gap-6 py-16 text-lg text-muted-foreground" },
          h("h2", { className: `${HEAD} text-3xl` }, "Our Story"),
          h("p", null, BRAND_INTRO),
          h("h2", { className: `${HEAD} text-3xl` }, "The Pak Clay difference"),
          ...DIFFERENCE.map((r) => h("p", { key: r.title }, h("strong", null, r.title + ". "), r.body)),
          h("h2", { className: `${HEAD} text-3xl` }, "What We Stand For"),
          ...OUR_VALUES.map((r) => h("p", { key: r.title }, h("strong", null, r.title + ". "), r.body)),
          h("h2", { className: `${HEAD} text-3xl` }, "What We Make"),
          ...RANGES.map((r) => h("p", { key: r.slug }, a(`/categories/${r.slug}`, r.name), " — " + r.blurb)),
          h("h2", { className: `${HEAD} text-3xl` }, "How it works"),
          ...HOW_IT_WORKS.map((r) => h("p", { key: r.title }, h("strong", null, r.title + ". "), r.body)),
          h("p", null, a("/categories", "Browse our categories"), " or get in touch on WhatsApp for a sample."),
        ),
      )
    case "/terms":
      return page(
        h("h1", { className: "text-center font-heading text-6xl font-semibold sm:text-7xl" }, "Terms of Use"),
        h(
          "div",
          { className: "mx-auto flex max-w-3xl flex-col gap-4 py-16 text-lg text-muted-foreground" },
          h("p", null, `Last updated ${TERMS_UPDATED}`),
          h("p", null, TERMS_INTRO),
          ...TERMS_SECTIONS.flatMap((t) => [
            h("h2", { key: t.title, className: `${HEAD} mt-4 text-3xl` }, t.title),
            ...t.body.map((b) => h("p", { key: t.title + b }, b)),
          ]),
        ),
      )
    case "/contact":
      return page(
        centeredTitle(
          "Get in Touch",
          "The fastest way to reach us is WhatsApp — message us for samples, pricing, or anything else about our clay and terracotta tiles.",
        ),
        h(
          "div",
          { className: "mx-auto flex max-w-2xl flex-col gap-3 text-base" },
          h("p", null, "WhatsApp: ", a("https://wa.me/923004617715", CONTACT_PHONES[0].display)),
          h("p", null, "Email: ", a(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL)),
          CONTACT_PHONES.map((x) => h("p", { key: x.href }, "Phone: ", a(x.href, x.display))),
          CONTACT_HOURS.map((x) => h("p", { key: x.days }, `${x.days}: ${x.hours}`)),
          CONTACT_LOCATIONS.map((x) =>
            h("div", { key: x.label }, h("h2", { className: "font-medium" }, x.label), h("p", { className: "text-muted-foreground" }, x.address)),
          ),
        ),
      )
    case "/categories": {
      const roots = await populatedRoots()
      if (!roots) return null
      return page(centeredTitle("Our Categories", "Roof, floor, and wall tiles grouped the way you'd ask for them."), categoryLinks(roots, "All categories"))
    }
    case "/products": {
      const products = await getProducts()
      if (!products) return null
      return page(centeredTitle("Products", "Browse our full catalog of clay and terracotta tiles."), productGrid(products, "Tile products"))
    }
    case "/new-arrivals": {
      const products = await getProducts()
      if (!products) return null
      return page(centeredTitle("New Arrivals", "Our latest additions to the catalog."), productGrid(products.slice(0, 12), "New arrival tiles"))
    }
    case "/blog": {
      const posts = await getPosts()
      if (!posts) return null
      return page(
        centeredTitle("Blog", "Stories, guides, and updates from Pak Clay."),
        h(
          "div",
          { className: "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3" },
          posts.map((p) =>
            h(
              "article",
              { key: p.slug, className: "rounded-xl border border-border p-5" },
              h("h2", { className: "font-heading text-xl" }, a(`/blog/${p.slug}`, p.title, "hover:underline")),
              h("p", { className: "mt-2 text-base text-muted-foreground" }, plain(p.excerpt)),
            ),
          ),
        ),
      )
    }
    default:
      return null
  }
}

function frame(content: El): El {
  return h(
    Fragment,
    null,
    h(
      "header",
      null,
      h("div", { className: "h-8 border-b border-border bg-muted" }),
      h(
        "div",
        { className: "bg-white" },
        h(
          "div",
          { className: "mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6" },
          h("a", { href: "/", className: "shrink-0" }, h("img", { src: "/logo.png", alt: "PAKCLAY.COM", width: 1089, height: 161, className: "h-9 w-auto sm:h-10" })),
        ),
      ),
      h(
        "nav",
        { className: "hidden bg-navy lg:block", "aria-label": "Main" },
        h(
          "div",
          { className: "mx-auto flex min-h-12 max-w-7xl flex-wrap items-center justify-center gap-3 px-4 sm:px-6" },
          a(ABOUT_LINK.to, ABOUT_LINK.label, "px-2 text-lg font-medium text-navy-foreground"),
          a("/categories", "Categories", "px-2 text-lg font-medium text-navy-foreground"),
          NAV_LINKS.filter((l) => l.to !== "/" && l.to !== ABOUT_LINK.to).map((l) =>
            h("a", { key: l.to, href: l.to, className: "px-2 text-lg font-medium text-navy-foreground" }, l.label),
          ),
        ),
      ),
    ),
    content,
    h(
      "footer",
      { className: "border-t border-border bg-muted" },
      h(
        "div",
        { className: "mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:px-6" },
        h("p", null, "Pak Clay, clay and terracotta tile manufacturer, Lahore, since 1982."),
        h(
          "p",
          null,
          a(`mailto:${CONTACT_EMAIL}`, CONTACT_EMAIL, "hover:underline"),
          CONTACT_PHONES.map((x) => h(Fragment, { key: x.href }, " | ", a(x.href, x.display, "hover:underline"))),
        ),
        h(
          "nav",
          { "aria-label": "Footer", className: "flex flex-wrap gap-x-4 gap-y-1" },
          a("/contact", "Contact", "hover:underline"),
          [ABOUT_LINK, ...LEGAL_LINKS].map((l) => h(Fragment, { key: l.to }, a(l.to, l.label, "hover:underline"))),
        ),
      ),
    ),
  )
}

// ---------------------------------------------------------------- entry point

const pages = new Map<string, { html: string; expires: number }>()

/** The page's content as HTML, or null when there is none to add (unknown page, or the data could not be read). */
export async function renderPageContent(pathname: string): Promise<string | null> {
  const hit = pages.get(pathname)
  if (hit && hit.expires > Date.now()) return hit.html
  try {
    const m = /^\/(products|categories|blog)\/([^/]+)$/.exec(pathname)
    const content = m
      ? await (m[1] === "products" ? productPage : m[1] === "categories" ? categoryPage : blogPage)(m[2])
      : await staticPage(pathname)
    if (!content) return null
    const html = renderToStaticMarkup(frame(content))
    if (pages.size >= MAX_PAGES) pages.delete(pages.keys().next().value as string)
    pages.delete(pathname)
    pages.set(pathname, { html, expires: Date.now() + TTL_MS })
    return html
  } catch (err) {
    console.error(`[page-content] ${pathname}:`, err instanceof Error ? err.message : err)
    return null
  }
}

/** Puts the content in front of the app's own (empty) root element. */
export function injectPageContent(shell: string, content: string | null): string {
  if (!content) return shell
  return shell.replace('<div id="root"></div>', (root) => `<div id="server-content">${content}</div>\n    ${root}`)
}
