import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { SpecSheetSource } from "@/components/shared/download-spec-sheet-button"

export interface DownloadableProduct extends SpecSheetSource {
  id: string
  category_id: string | null
}

interface UseDownloadableProductsResult {
  products: DownloadableProduct[]
  isLoading: boolean
}

const COLUMNS =
  "id, name, slug, category_id, size, thickness, finish, country_of_origin, brand, merchant, sku, availability, manufacturer, description, cover_image_url, categories ( name ), product_images ( image_url, sort_order ), product_attributes ( attribute_type, value )"

/** Products page for /downloads (01-SITE-MAP.md) — spec sheets + full catalog. */
export function useDownloadableProducts(): UseDownloadableProductsResult {
  const [products, setProducts] = useState<DownloadableProduct[]>([])
  const [isLoading, setIsLoading] = useState(() => supabase !== null)

  useEffect(() => {
    if (!supabase) return

    let cancelled = false

    supabase
      .from("products")
      .select(COLUMNS)
      .order("name", { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return
        if (!error) {
          const rows = (data ?? []) as unknown as (DownloadableProduct & { categories: { name: string } | null })[]
          setProducts(
            rows.map(({ categories, ...rest }) => ({ ...rest, category_name: categories?.name ?? null }))
          )
        }
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { products, isLoading }
}
