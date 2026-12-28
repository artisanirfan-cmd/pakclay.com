import { RelatedPosts } from "@/components/blog/related-posts"
import { keywordsOf } from "@/lib/related-content"
import { useDocumentHead } from "@/hooks/use-document-head"
import { FaqAccordion } from "@/components/blog/faq-accordion"
import { MarkdownContent } from "@/components/blog/markdown-content"
import { JsonLd } from "@/components/seo/json-ld"
import { getCategorySeo } from "@/lib/seo/category-seo"
import { breadcrumbJsonLd, productFaqJsonLd } from "@/lib/seo/json-ld"
import { shareImage } from "@/lib/seo/image"
import { joinList, truncateAtWord } from "@/lib/seo/text"
import { useEffect, useMemo, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FilterSidebar } from "@/components/products/filter-sidebar"
import { ProductCard } from "@/components/products/product-card"
import { ProductRail } from "@/components/shared/product-rail"
import { Pagination } from "@/components/shared/pagination"
import { useCategory } from "@/hooks/use-category"
import { useLinkableCategories } from "@/hooks/use-linkable-categories"
import { useCategories } from "@/hooks/use-categories"
import { useFeaturedProducts } from "@/hooks/use-featured-products"
import { useFilterTypes } from "@/hooks/use-filter-types"
import { useProducts } from "@/hooks/use-products"
import { getCategoryAncestors, getCategoryChildren } from "@/lib/category-tree"
import { getMergedCategoryIds } from "@/lib/category-membership"
import { useCategoryProductCounts } from "@/hooks/use-category-product-counts"
import { buildWhatsAppUrl } from "@/lib/whatsapp"
import {
  filtersToSearchParams,
  parseFiltersFromSearchParams,
  parseSortFromSearchParams,
  toggleFilterValue,
  type SortOption,
} from "@/lib/product-filters"

const PAGE_SIZE = 12

// /categories/[slug] — shared template for both main categories and
// subcategories, filtered by category_id (11-CATEGORY-LISTING-SPEC.md).
export function CategoryDetail() {
  const { slug } = useParams<{ slug: string }>()
  const { category, isLoading, error } = useCategory(slug)
  const { categories } = useCategories()
  const [searchParams, setSearchParams] = useSearchParams()
  const [page, setPage] = useState(1)

  const activeFilters = parseFiltersFromSearchParams(searchParams)
  const sort = parseSortFromSearchParams(searchParams)

  // Merged membership: products attached to this category, its descendants,
  // and every other category with the same use/material (category-membership.ts)
  // — e.g. Terracotta Tiles shows all terracotta products. Formerly: descendants only,
  // not just this one directly — a root category like Floor Tiles has real products
  // filed under a child (Terracotta Floor Tiles), and the page should show
  // them instead of a false "coming soon" (UX_AUDIT_REPORT.md finding 2.1).
  const { counts: categoryCounts } = useCategoryProductCounts()
  const categoryIds = useMemo(
    () => (category ? getMergedCategoryIds(categories, category.id, categoryCounts.size > 0 ? categoryCounts : undefined) : null),
    [category, categories, categoryCounts],
  )

  const topPicks = useFeaturedProducts(8, categoryIds)
  const { filterGroups, isLoading: filtersLoading } = useFilterTypes()
  const { products, facetCounts, isLoading: productsLoading, error: productsError } = useProducts(
    activeFilters,
    sort,
    categoryIds
  )

  useEffect(() => {
    setPage(1)
  }, [searchParams, slug])

  const ancestors = category ? getCategoryAncestors(categories, category.id) : []
  const { categories: linkableCategories } = useLinkableCategories()
  const children = category ? getCategoryChildren(linkableCategories, category.id) : []
  const pageCount = Math.max(1, Math.ceil(products.length / PAGE_SIZE))
  const pagedProducts = products.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  // Title/description are built only from real data (the category's name and
  // parent, its real product count and product names). A category with no
  // products at all is a thin page: it is set noindex (and kept out of the
  // sitemap by the server) until products are added. Active filters (the
  // ?color=... query) vary the visible list but not the page's identity, so
  // the canonical stays the bare path and the description omits the count.
  const hasActiveFilters = Object.values(activeFilters).some((values) => values.length > 0)
  const parentName = ancestors[ancestors.length - 1]?.name
  const seo = getCategorySeo(category?.slug)
  const seoFaqs = (seo?.faqs ?? []).map((f, i) => ({ id: `faq-${i}`, question: f.q, answer: f.a, sort_order: i + 1 }))
  const isEmptyCategory = !productsLoading && !hasActiveFilters && products.length === 0
  useDocumentHead(
    category && !productsLoading
      ? {
          title: seo?.seo_title ?? (/tiles?\b/i.test(category.name) ? category.name : `${category.name} Tiles`),
          description: seo?.meta_description ?? truncateAtWord(
            isEmptyCategory
              ? `Browse ${category.name} at PAKCLAY.COM. Products for this category are being added — contact us on WhatsApp for availability.`
              : hasActiveFilters || products.length === 0
                ? `Browse ${category.name} from PAKCLAY.COM. Filter by type, pattern, material, finish and color, then request a free sample.`
                : products.length === 1
                  ? `Browse ${category.name}${parentName ? ` in our ${parentName} range` : ""}: ${products[0].name}. Request a free sample from PAKCLAY.COM.`
                  : `Browse ${products.length} products in ${category.name}${parentName ? `, part of our ${parentName} range` : ""}, including ${joinList(
                      products.slice(0, 2).map((p) => p.name),
                    )}. Request a free sample from PAKCLAY.COM.`,
            155,
          ),
          path: `/categories/${category.slug}`,
          image: shareImage(category.cover_image_url ?? products[0]?.cover_image_url, 630),
          imageAlt: category.name,
          noindex: isEmptyCategory,
        }
      : null,
  )

  function handleToggle(filterType: string, value: string) {
    const next = toggleFilterValue(activeFilters, filterType, value)
    setSearchParams(filtersToSearchParams(next, sort), { replace: true })
  }

  function handleClearAll() {
    setSearchParams(filtersToSearchParams({}, sort), { replace: true })
  }

  function handleSortChange(value: SortOption | null) {
    if (!value) return
    setSearchParams(filtersToSearchParams(activeFilters, value), { replace: true })
  }

  if (isLoading) {
    return (
      <main className="min-h-svh flex-1">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
          <Skeleton className="mx-auto h-8 w-64" />
        </div>
      </main>
    )
  }

  if (error || !category) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-2 px-6 py-24 text-center">
        <h1 className="font-heading text-2xl">Category not found</h1>
        <p className="text-sm text-muted-foreground">
          We couldn't find that category. Browse all categories instead.
        </p>
        <Button className="mt-4" nativeButton={false} render={<Link to="/categories" />}>
          View All Categories
        </Button>
      </main>
    )
  }

  return (
    <main className="flex-1">
      <JsonLd
        data={[productFaqJsonLd(seoFaqs), breadcrumbJsonLd([
          { name: "Home", path: "/" },
          ...ancestors.map((a) => ({ name: a.name, path: `/categories/${a.slug}` })),
          { name: category.name, path: `/categories/${category.slug}` },
        ])]}
      />
      {/* Header band: breadcrumb, title, sub-category chips */}
      <section className="bg-panel-navy">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-10 sm:px-6 lg:py-14">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-foreground hover:underline">
              Home
            </Link>
            {ancestors.map((ancestor) => (
              <span key={ancestor.id} className="flex items-center gap-1">
                <ChevronRightIcon className="size-3.5" />
                <Link to={`/categories/${ancestor.slug}`} className="hover:text-foreground hover:underline">
                  {ancestor.name}
                </Link>
              </span>
            ))}
            <span className="flex items-center gap-1">
              <ChevronRightIcon className="size-3.5" />
              <span className="text-foreground">{category.name}</span>
            </span>
          </nav>

          <h1 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">{category.name}</h1>
          {seo && <p className="max-w-3xl text-lg leading-relaxed text-foreground/85">{seo.intro}</p>}

          {children.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="mr-1 text-sm text-muted-foreground">Sub-categories:</span>
              {children.map((child) => (
                <Link
                  key={child.id}
                  to={`/categories/${child.slug}`}
                  className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12">
          <aside aria-label="Filters" className="lg:sticky lg:top-6 lg:self-start">
            <FilterSidebar
              filterGroups={filterGroups}
              facetCounts={facetCounts}
              activeFilters={activeFilters}
              isLoading={filtersLoading}
              onToggle={handleToggle}
              onClearAll={handleClearAll}
            />
          </aside>

          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[15px] text-muted-foreground" aria-live="polite">
                {productsLoading
                  ? "Loading tiles…"
                  : `Showing ${products.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, products.length)} of ${products.length} ${products.length === 1 ? "tile" : "tiles"}`}
              </p>
              <Select value={sort} onValueChange={handleSortChange}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Sort">{(value: string) => (value === "name-asc" ? "Name A–Z" : "Newest first")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="name-asc">Name A–Z</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {productsLoading ? (
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <Skeleton className="aspect-square w-full rounded-xl" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ))}
              </div>
            ) : productsError || products.length === 0 ? (
              <div className="rounded-2xl border border-border p-8 text-center">
                <p className="text-muted-foreground">
                  {Object.values(activeFilters).some((v) => v.length > 0)
                    ? "No tiles match these filters. Try removing one."
                    : "Products in this category are coming soon. In the meantime, get in touch and we'll walk you through what's available."}
                </p>
                <Button
                  size="lg"
                  className="mt-6 h-12 px-6 text-base"
                  nativeButton={false}
                  render={
                    <a
                      href={buildWhatsAppUrl(`Hi, I'm interested in ${category.name}. Could you share more details?`)}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                >
                  Ask About {category.name} on WhatsApp
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
                  <h2 className="sr-only">Tile products in this category</h2>
                  {pagedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                <Pagination page={page} pageCount={pageCount} onPageChange={setPage} />
              </>
            )}
          </div>
        </div>

        <div className="mt-16">
          <ProductRail
            title="Top Picks Today"
            emptyCopy="We're still building our top picks for this category — check back soon."
            products={topPicks.products}
            isLoading={topPicks.isLoading}
            hideWhenEmpty
            minCount={3}
            tone="warm"
          />
        </div>
      </div>
      {seo && (
        <section aria-label={`${category.name} buying guide`} className="mx-auto w-full max-w-4xl px-4 pb-16 sm:px-6">
          <MarkdownContent>{seo.description}</MarkdownContent>
          <h2 className="mt-12 mb-4 font-heading text-3xl font-semibold sm:text-4xl">Questions buyers ask</h2>
          <FaqAccordion faqs={seoFaqs} withHeading={false} openFirst />
        </section>
      )}
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <RelatedPosts keywords={keywordsOf(category.name, ...ancestors.map((a) => a.name))} />
      </div>
    </main>
  )
}
