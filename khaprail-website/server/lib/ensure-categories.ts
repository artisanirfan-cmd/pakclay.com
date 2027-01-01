import { createClient } from "@supabase/supabase-js"

// Idempotent category seed, run once at server start with the service-role
// key (same pattern as blog-publisher.ts). Inserts any category below whose
// slug is missing; never edits or deletes existing rows. Products appear in
// them automatically through the merged-membership rule
// (src/lib/category-membership.ts), so these pages are never empty.
// Edit the list, or manage categories in /admin/categories (an admin-deleted
// row listed here is re-created on the next restart; remove it from the list
// too to retire it for good).

interface CategorySpec {
  name: string
  slug: string
  parentSlug: string | null // null = top-level category
  sort_order: number
  reparent?: boolean // existing row is moved under parentSlug even if it already has a parent
}

// One-shot product moves: a product is moved only while it is still in
// `from` (so a later admin re-categorisation is never overwritten).
const PRODUCT_MOVES: { product: string; from: string; to: string }[] = [
  { product: "terracotta-red-brick-gutka-tiles", from: "outdoor-wall-tiles-terracotta", to: "red-gutka-bricks" },
  { product: "red-gutka-bricks-living-room-wall-tiles", from: "living-room-wall-tiles-terracotta", to: "red-gutka-bricks" },
  { product: "handmade-natural-yellow-gutka-brick-kitchen-wall-tiles", from: "kitchen-wall-tiles-terracotta", to: "yellow-gutka-bricks" },
  { product: "industrial-acid-proof-tiles", from: "industrial-tiles", to: "acid-proof-tiles" },
]

const SEED: CategorySpec[] = [
  { name: "Clay Roof Tiles", slug: "clay-roof-tiles", parentSlug: "roof-tiles", sort_order: 1 },
  { name: "Ceramic Roof Tiles", slug: "ceramic-roof-tiles", parentSlug: "roof-tiles", sort_order: 2 },
  { name: "Brick Roof Tiles", slug: "brick-roof-tiles", parentSlug: "roof-tiles", sort_order: 3 },
  { name: "Wall Niches", slug: "wall-niches", parentSlug: "wall-tiles", sort_order: 20 },
  // Client category plan (Jan 2027): 6 main categories with their subcategories.
  // Kitchen / Bathroom wall + floor move under their room; Wall Tiles and Floor
  // Tiles still list them (merge rule), so nothing disappears from those pages.
  { name: "Kitchen Wall Tiles", slug: "kitchen-wall-tiles", parentSlug: "kitchen-tiles", sort_order: 1, reparent: true },
  { name: "Kitchen Floor Tiles", slug: "kitchen-floor-tiles", parentSlug: "kitchen-tiles", sort_order: 2, reparent: true },
  { name: "Ceramic Mosaic Tiles", slug: "ceramic-mosaic-tiles", parentSlug: "kitchen-tiles", sort_order: 3 },
  { name: "Mosaic Kitchen Wall Tiles", slug: "mosaic-kitchen-wall-tiles", parentSlug: "ceramic-mosaic-tiles", sort_order: 1, reparent: true },
  { name: "Bathroom Wall Tiles", slug: "bathroom-wall-tiles", parentSlug: "bathroom-tiles", sort_order: 1, reparent: true },
  { name: "Bathroom Floor Tiles", slug: "bathroom-floor-tiles", parentSlug: "bathroom-tiles", sort_order: 2, reparent: true },
  { name: "Red Gutka Bricks", slug: "red-gutka-bricks", parentSlug: "brick-tiles", sort_order: 1 },
  { name: "Yellow Gutka Bricks", slug: "yellow-gutka-bricks", parentSlug: "brick-tiles", sort_order: 2 },
  { name: "Tassu Design", slug: "tassu-design", parentSlug: "brick-tiles", sort_order: 3 },
  { name: "Acid Resistant Tiles", slug: "acid-resistant-tiles", parentSlug: "industrial-tiles", sort_order: 1 },
  { name: "Acid Proof Tiles", slug: "acid-proof-tiles", parentSlug: "industrial-tiles", sort_order: 2 },
  { name: "Natural Stone Wall Tiles", slug: "natural-stone-wall-tiles", parentSlug: "stone-tiles", sort_order: 1 },
  { name: "Natural Stone Floor Tiles", slug: "natural-stone-floor-tiles", parentSlug: "stone-tiles", sort_order: 2 },
  { name: "Clay Wall Tiles", slug: "clay-wall-tiles", parentSlug: "clay-tiles", sort_order: 1 },
  { name: "Clay Floor Tiles", slug: "clay-floor-tiles", parentSlug: "clay-tiles", sort_order: 2 },
]

export async function ensureCategories(): Promise<number> {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return 0
  const db = createClient(url, key, { auth: { persistSession: false } })
  let created = 0
  for (const spec of SEED) {
    const { data: existing } = await db.from("categories").select("id, parent_id").eq("slug", spec.slug).maybeSingle()
    if (existing) {
      // Only fix a seeded category that was left top-level (e.g. Wall Niches was briefly seeded at the root).
      if (spec.parentSlug && (spec.reparent || !existing.parent_id)) {
        const { data: p } = await db.from("categories").select("id").eq("slug", spec.parentSlug).maybeSingle()
        if (p && p.id !== existing.parent_id && p.id !== existing.id) {
          await db.from("categories").update({ parent_id: p.id, sort_order: spec.sort_order }).eq("id", existing.id)
          console.log(`[ensure-categories] moved ${spec.slug} under ${spec.parentSlug}`)
        }
      }
      continue
    }
    let parentId: string | null = null
    if (spec.parentSlug) {
      const { data: parent } = await db.from("categories").select("id").eq("slug", spec.parentSlug).maybeSingle()
      if (!parent) continue
      parentId = parent.id
    }
    const { error } = await db.from("categories").insert({
      name: spec.name,
      slug: spec.slug,
      parent_id: parentId,
      sort_order: spec.sort_order,
    })
    if (error) console.error("[ensure-categories]", spec.slug, error.message)
    else {
      created++
      console.log(`[ensure-categories] created ${spec.slug}`)
    }
  }
  await moveProducts(db)
  return created
}

async function moveProducts(db: any) {
  for (const m of PRODUCT_MOVES) {
    const [{ data: from }, { data: to }] = await Promise.all([
      db.from("categories").select("id").eq("slug", m.from).maybeSingle(),
      db.from("categories").select("id").eq("slug", m.to).maybeSingle(),
    ])
    if (!from || !to) continue
    const { data, error } = await db.from("products").update({ category_id: to.id }).eq("slug", m.product).eq("category_id", from.id).select("id")
    if (error) console.error("[ensure-categories] move", m.product, error.message)
    else if (data?.length) console.log(`[ensure-categories] moved product ${m.product} -> ${m.to}`)
  }
}

export function startEnsureCategories() {
  setTimeout(() => ensureCategories().catch((e) => console.error("[ensure-categories]", e)), 10_000)
}
