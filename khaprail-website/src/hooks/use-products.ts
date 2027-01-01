import { useEffect, useRef, useState } from "react"
import { supabase } from "@/lib/supabase"
import { findProductIdsMatchingQuery } from "@/lib/product-search"
import { useCategories } from "@/hooks/use-categories"
import { classify, type FacetKey } from "@/lib/facets"
import type { Product } from "@/types/product"
import type { ActiveFilters, SortOption } from "@/lib/product-filters"

interface UseProductsResult {
  products: Product[]
  /** Live result counts per filter_type/value, scoped to the current result set (04-PRODUCT-LISTING-FILTERS.md). */
  facetCounts: Record<string, Record<string, number>>
  isLoading: boolean
  error: string | null
}

const PRODUCT_COLUMNS = "id, name, slug, category_id, size, cover_image_url, is_featured, is_new, price, created_at"

/**
 * Reads the `products` table, applying AND-across-filter-types /
 * OR-within-a-filter-type semantics against `product_attributes`
 * (04-PRODUCT-LISTING-FILTERS.md). With no active filters, returns every
 * product sorted per `sort`. Pass `categoryId` to scope to one category
 * (11-CATEGORY-LISTING-SPEC.md's listing template) — a single id matches
 * that category exactly, an array (e.g. `getDescendantCategoryIds`) also
 * includes products attached to any of its subcategories, so a root
 * category page shows real inventory filed under its children instead of
 * a false "coming soon". Pass `searchQuery` (the /search page's `?q=`) to
 * additionally require a real name/category match — combined with any
 * active filters via the same id-intersection approach, not a
 * second/competing query path.
 */
export function useProducts(
  filters: ActiveFilters,
  sort: SortOption,
  categoryId?: string | string[] | null,
  searchQuery?: string
): UseProductsResult {
  const [products, setProducts] = useState<Product[]>([])
  const [facetCounts, setFacetCounts] = useState<Record<string, Record<string, number>>>({})
  const [isLoading, setIsLoading] = useState(() => supabase !== null)
  const [error, setError] = useState<string | null>(() =>
    supabase ? null : "Supabase project not configured yet"
  )

  const { categories } = useCategories()
  const categoriesRef = useRef(categories)
  categoriesRef.current = categories
  const categoriesReady = categories.length > 0

  const filtersKey = JSON.stringify(
    Object.entries(filters)
      .map(([type, values]) => [type, [...values].sort()] as const)
      .sort(([a], [b]) => a.localeCompare(b))
  )
  // Stable primitive to depend on below — `categoryId` can be a fresh array
  // literal on every render (e.g. `getDescendantCategoryIds(...)` computed
  // inline by a caller), which would otherwise refetch on every render.
  const categoryKey = Array.isArray(categoryId) ? categoryId.slice().sort().join(",") : (categoryId ?? "")

  useEffect(() => {
    if (!supabase) return
    const client = supabase

    let cancelled = false
    setIsLoading(true)
    setError(null)

    async function run() {
      const activeFilters: ActiveFilters = JSON.parse(filtersKey).reduce(
        (acc: ActiveFilters, [type, values]: [string, string[]]) => {
          acc[type] = values
          return acc
        },
        {}
      )
      const activeEntries = Object.entries(activeFilters)
      let searchIds: Set<string> | null = null
      if (searchQuery?.trim()) {
        searchIds = await findProductIdsMatchingQuery(client, searchQuery)
      }

      // Derived from `categoryKey` (already in the deps array below), not
      // the raw `categoryId` param, so this effect doesn't need to close
      // over it directly.
      const categoryIds = categoryKey ? categoryKey.split(",") : []

      let query = client.from("products").select(PRODUCT_COLUMNS)
      if (categoryIds.length > 0) {
        query = query.in("category_id", categoryIds)
      }
      if (searchIds !== null) {
        query = query.in("id", [...searchIds])
      }
      query =
        sort === "name-asc"
          ? query.order("name", { ascending: true })
          : query.order("created_at", { ascending: false })

      const { data: productRows, error: productError } = await query
      if (productError) throw productError
      const baseProducts = (productRows ?? []) as Product[]

      // Filters are worked out in the browser from each tile's category, name
      // and size (src/lib/facets.ts), the same way as the newest Pak Clay
      // sites. Counts come from the unfiltered list so they stay put while
      // boxes are ticked; OR within a group, AND across groups.
      const byId = new Map(categoriesRef.current.map((c) => [c.id, c]))
      const chain = (id: string | null) => {
        const out: string[] = []
        let cur = id ? byId.get(id) : undefined
        let guard = 0
        while (cur && guard++ < 10) {
          out.push(cur.name)
          cur = cur.parent_id ? byId.get(cur.parent_id) : undefined
        }
        return out
      }
      const classified = baseProducts.map((p) => ({
        p,
        facets: classify({ name: p.name, size: p.size, categoryNames: chain(p.category_id) }),
      }))
      const counts: Record<string, Record<string, number>> = {}
      for (const { facets } of classified) {
        for (const key of Object.keys(facets) as FacetKey[]) {
          for (const v of facets[key]) {
            const byValue = (counts[key] ??= {})
            byValue[v] = (byValue[v] ?? 0) + 1
          }
        }
      }
      const finalProducts = classified
        .filter(({ facets }) =>
          activeEntries.every(([key, values]) => values.some((v) => facets[key as FacetKey]?.includes(v))),
        )
        .map(({ p }) => p)

      return { finalProducts, counts }
    }

    run()
      .then(({ finalProducts, counts }) => {
        if (cancelled) return
        setProducts(finalProducts)
        setFacetCounts(counts)
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : "Failed to load products")
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [filtersKey, sort, categoryKey, searchQuery, categoriesReady])

  return { products, facetCounts, isLoading, error }
}
