// Search text for category pages: title, meta description, intro, buying guide
// and FAQs, one file per category in content/categories/seo/<slug>.json.
// The server renders the same files in server/lib/page-content.ts, so a crawler
// without JavaScript and a visitor read the same words. A category without a
// file keeps its automatic title and description.

export interface CategorySeo {
  slug: string
  version: string
  focus_keyword: string
  secondary_keywords: string[]
  seo_title: string
  meta_description: string
  intro: string
  description: string
  faqs: { q: string; a: string }[]
}

const files = import.meta.glob<CategorySeo>("../../../content/categories/seo/*.json", { eager: true, import: "default" })
const bySlug = new Map(Object.values(files).map((f) => [f.slug, f]))

export function getCategorySeo(slug: string | undefined): CategorySeo | null {
  return (slug && bySlug.get(slug)) || null
}
