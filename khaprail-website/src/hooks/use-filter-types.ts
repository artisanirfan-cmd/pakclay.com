import { useEffect, useMemo, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useCategories } from "@/hooks/use-categories"
import { classify, DIMENSIONS, parseSize, type FacetKey } from "@/lib/facets"
import type { FilterType } from "@/types/product"

interface UseFilterTypesResult {
  /** Filter values grouped by dimension (size, finish, material, space, room, design, colour). */
  filterGroups: Record<string, FilterType[]>
  isLoading: boolean
  error: string | null
}

/**
 * Filter groups for the listing pages. Same scheme as the newest Pak Clay
 * sites (src/lib/facets.ts): every tile is classified from its category,
 * name and size, and only values that at least one real tile has are offered.
 * Nothing is hardcoded per product; a new tile or category is picked up
 * from its words.
 */
export function useFilterTypes(): UseFilterTypesResult {
  const { categories } = useCategories()
  const [rows, setRows] = useState<{ name: string; size: string | null; category_id: string | null }[] | null>(null)
  const [error, setError] = useState<string | null>(() => (supabase ? null : "Supabase project not configured yet"))

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    Promise.resolve(supabase.from("products").select("name, size, category_id")).then(({ data, error: e }) => {
      if (cancelled) return
      if (e) setError(e.message)
      setRows(data ?? [])
    })
    return () => {
      cancelled = true
    }
  }, [])

  const filterGroups = useMemo(() => {
    const groups: Record<string, FilterType[]> = {}
    if (!rows || categories.length === 0) return groups
    const byId = new Map(categories.map((c) => [c.id, c]))
    const found: Record<FacetKey, Map<string, number>> = {
      space: new Map(), room: new Map(), material: new Map(), size: new Map(), finish: new Map(), design: new Map(), colour: new Map(),
    }
    for (const r of rows) {
      const names: string[] = []
      let cur = r.category_id ? byId.get(r.category_id) : undefined
      let guard = 0
      while (cur && guard++ < 10) {
        names.push(cur.name)
        cur = cur.parent_id ? byId.get(cur.parent_id) : undefined
      }
      const f = classify({ name: r.name, size: r.size, categoryNames: names })
      for (const d of DIMENSIONS) for (const v of f[d.key]) found[d.key].set(v, (found[d.key].get(v) ?? 0) + 1)
    }
    for (const d of DIMENSIONS) {
      const slugs = [...found[d.key].keys()]
      if (d.key === "size") slugs.sort((a, b) => (parseSize(a)?.area ?? 0) - (parseSize(b)?.area ?? 0))
      else if (d.values) slugs.sort((a, b) => d.values!.findIndex((v) => v.slug === a) - d.values!.findIndex((v) => v.slug === b))
      if (slugs.length === 0) continue
      groups[d.key] = slugs.map((slug, i) => ({ id: `${d.key}:${slug}`, filter_type: d.key, value: slug, display_order: i }))
    }
    return groups
  }, [rows, categories])

  return { filterGroups, isLoading: rows === null || categories.length === 0, error }
}
