import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Server copy of src/lib/seo/category-seo.ts: the same content/categories/seo
// files, read once at start. A bad or missing file only means "no extra text".

export interface CategorySeo {
  slug: string
  /** Date the text was last changed; used as the page's <lastmod>. */
  version: string
  seo_title: string
  meta_description: string
  intro: string
  description: string
  faqs: { q: string; a: string }[]
}

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../content/categories/seo")
let bySlug: Map<string, CategorySeo> | null = null

export function getCategorySeo(slug: string): CategorySeo | null {
  if (!bySlug) {
    bySlug = new Map()
    try {
      for (const name of readdirSync(DIR).filter((n) => n.endsWith(".json"))) {
        try {
          const seo = JSON.parse(readFileSync(path.join(DIR, name), "utf8")) as CategorySeo
          bySlug.set(seo.slug, seo)
        } catch (e) {
          console.error("[category-seo] skipped", name, e)
        }
      }
    } catch {
      console.warn("[category-seo] no content/categories/seo folder")
    }
  }
  return bySlug.get(slug) ?? null
}
