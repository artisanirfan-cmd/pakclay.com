import { RelatedPosts } from "@/components/blog/related-posts"
import { keywordsOf } from "@/lib/related-content"
import { useDocumentHead } from "@/hooks/use-document-head"
import { JsonLd } from "@/components/seo/json-ld"
import { useCategories } from "@/hooks/use-categories"
import { getCategoryAncestors } from "@/lib/category-tree"
import { breadcrumbJsonLd, productFaqJsonLd, productJsonLd } from "@/lib/seo/json-ld"
import { FaqAccordion } from "@/components/blog/faq-accordion"
import { CheckIcon, MapPinIcon } from "lucide-react"
import { ProductStory, type StoryCard } from "@/components/pdp/product-story"
import { SectionNav } from "@/components/pdp/section-nav"
import { splitDescription } from "@/lib/pdp/description-sections"
import { useScrollSpy, useStickyHeaderHeight } from "@/hooks/use-scroll-spy"
import { shareImage } from "@/lib/seo/image"
import { cleanText, truncateAtWord } from "@/lib/seo/text"
import { lazy, Suspense, useMemo } from "react"
import { Link, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Gallery } from "@/components/pdp/gallery"
import { dedupeImages } from "@/lib/pdp/images"
import { AiSummaryCard } from "@/components/pdp/ai-summary-card"
import { CompareTable } from "@/components/pdp/compare-table"
import { SampleRequestDialog } from "@/components/pdp/sample-request-dialog"
import { ProductRail } from "@/components/shared/product-rail"
import { useProduct } from "@/hooks/use-product"
import type { ProductDetail as ProductDetailData } from "@/types/product"
import { useRelatedProducts } from "@/hooks/use-related-products"
import { useComparableProducts } from "@/hooks/use-comparable-products"
import { useExploreProducts } from "@/hooks/use-explore-products"

// @react-pdf/renderer is large (fontkit, its own layout engine) — load it
// only when a PDP actually mounts, not as part of every route's bundle.
const DownloadSpecSheetButton = lazy(() =>
  import("@/components/shared/download-spec-sheet-button").then((m) => ({ default: m.DownloadSpecSheetButton }))
)

// Story cards: the description's lead + each "## section" (only when the
// description is real copy), with the spec table placed after the
// "where it works" card (or at the end). Pure function of the product so the
// scroll-spy hook can know the section ids before the page renders.
function buildStory(product: ProductDetailData) {
  const fullDescription = cleanText(product.description)
  const productFaqCount = (product.seo?.faqs ?? []).filter((f) => f && f.q && f.a).length
  const hasSpecs = [
    product.brand, product.merchant, product.category_name, product.availability, product.sku,
    product.manufacturer, product.size, product.thickness, product.finish, product.country_of_origin,
  ].some(Boolean)
  const { lead, sections } = fullDescription ? splitDescription(product.description) : { lead: "", sections: [] }
  const storyCards: StoryCard[] = []
  if (lead) storyCards.push({ id: "about", label: "About", kind: "lead", markdown: lead })
  const usesIndex = sections.findIndex((s) => s.tiles.length > 0 || /where|use|works/i.test(s.title))
  sections.forEach((section, i) => {
    storyCards.push({ id: section.id, label: section.title, kind: "section", section })
    if (hasSpecs && i === usesIndex) storyCards.push({ id: "specs", label: "Specs", kind: "specs" })
  })
  if (hasSpecs && usesIndex === -1) storyCards.push({ id: "specs", label: "Specs", kind: "specs" })
  const galleryImages = dedupeImages(product.cover_image_url, product.product_images)
  const navItems = [
    ...storyCards.map((c) => ({ id: c.id, label: c.label })),
    ...(productFaqCount > 0 ? [{ id: "faq", label: "FAQ" }] : []),
  ]
  return { storyCards, galleryImages, navItems }
}

// /products/[slug] — product detail page (05-PDP-SPEC.md, Store.com
// reference pattern): single photo + one thumbnail, title + price, spec
// table, "Get a Sample," "About This Item" accordion, "Similar Products,"
// "Compare With Similar Items" (real-data-gated), "Explore More Products."
export function ProductDetail() {
  const { slug } = useParams<{ slug: string }>()
  const { product, isLoading, error } = useProduct(slug)

  const relatedProducts = useRelatedProducts(product?.category_id ?? null, product?.id ?? "")
  const comparableProducts = useComparableProducts(product?.category_id ?? null, product?.id ?? "")
  const exploreProducts = useExploreProducts(product?.id ?? "")
  const { categories } = useCategories()
  const story = useMemo(() => (product ? buildStory(product) : null), [product])
  const headerHeight = useStickyHeaderHeight()
  const activeSection = useScrollSpy(story?.navItems.map((i) => i.id) ?? [])

  // Real fields only: a product whose description is still placeholder copy
  // (cleanText() returns "") gets a description built from its real name,
  // category and size instead — never the placeholder text.
  useDocumentHead(
    product
      ? {
          // A category can share a product's exact name (e.g. "Marble Living
          // Room Wall Tiles"); the suffix keeps the two titles distinct.
          title: product.seo?.seo_title || (() => {
            const category = product.category_name
            if (!category) return product.name
            const sameName = category.toLowerCase().includes(product.name.toLowerCase())
            const candidate = sameName ? `${product.name} — Product Details` : `${product.name} — ${category}`
            return candidate.length <= 50 ? candidate : product.name
          })(),
          description:
            product.seo?.meta_description ||
            truncateAtWord(cleanText(product.description), 155) ||
            `${product.name}${product.category_name ? ` — ${product.category_name}` : ""} from PAKCLAY.COM${
              product.size ? `, size ${product.size}` : ""
            }. See photos and request a free sample.`,
          path: `/products/${product.slug}`,
          image: shareImage(product.cover_image_url ?? product.product_images[0]?.image_url, 630),
          imageAlt: product.seo?.image_alt || product.name,
          type: "product",
          product: { priceAmount: product.price },
        }
      : null,
  )

  if (isLoading) {
    return (
      <main className="min-h-svh flex-1">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </main>
    )
  }

  if (error || !product) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-2 px-6 py-24 text-center">
        <h1 className="font-heading text-2xl">Product not found</h1>
        <p className="text-sm text-muted-foreground">
          We couldn't find that product. Browse the full catalog instead.
        </p>
        <Button className="mt-4" nativeButton={false} render={<Link to="/products" />}>
          View All Products
        </Button>
      </main>
    )
  }

  const productCategory = product.category_id ? categories.find((c) => c.id === product.category_id) : undefined
  const productCrumbs = [
    { name: "Home", path: "/" },
    ...(productCategory ? [...getCategoryAncestors(categories, productCategory.id), productCategory] : []).map((c) => ({
      name: c.name,
      path: `/categories/${c.slug}`,
    })),
    { name: product.name, path: `/products/${product.slug}` },
  ]

  const fullDescription = cleanText(product.description)
  const productFaqs = (product.seo?.faqs ?? [])
    .filter((f) => f && f.q && f.a)
    .map((f, i) => ({ id: `faq-${i}`, question: f.q, answer: f.a, sort_order: i + 1 }))
  const shortDescription = truncateAtWord(fullDescription, 200)

  // Hero chips: real fields only (attributes, category, size/finish, origin).
  const factChips = Array.from(
    new Set(
      [
        ...product.product_attributes.map((a) => a.value),
        product.category_name,
        product.size,
        product.finish,
        product.thickness,
        product.country_of_origin ? `Made in ${product.country_of_origin}` : null,
      ].filter((v): v is string => !!v && v.trim().length > 0),
    ),
  ).slice(0, 5)

  const { storyCards, galleryImages } = story ?? { storyCards: [], galleryImages: [] }
  const navItems = story?.navItems ?? []

  return (
    <main className="flex-1">
      <JsonLd data={[productJsonLd(product), breadcrumbJsonLd(productCrumbs), productFaqJsonLd(productFaqs)]} />
      {/* Hero: photo panel + info panel (2026-12-04 redesign: summary first). */}
      <section className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0 bg-muted px-4 py-6 sm:px-8 sm:py-10 lg:px-12 lg:py-14">
          <Gallery
            productName={product.name}
            coverImageUrl={product.cover_image_url}
            productImages={product.product_images}
            heroAlt={product.seo?.image_alt}
          />
        </div>

        <div className="flex flex-col justify-center gap-6 bg-panel-navy px-4 py-10 sm:px-10 lg:px-14 lg:py-16">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              {productCrumbs.slice(0, -1).map((crumb, index, all) => (
                <li key={crumb.path} className="flex items-center gap-1.5">
                  <Link to={crumb.path} className="hover:text-foreground hover:underline">
                    {crumb.name}
                  </Link>
                  {index < all.length - 1 && <span aria-hidden="true">/</span>}
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex flex-col gap-3">
            {product.category_name && (
              <p className="text-xs font-semibold tracking-[0.15em] text-primary uppercase">{product.category_name}</p>
            )}
            <h1 className="font-heading text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl">{product.name}</h1>
            {product.price != null && (
              <p className="font-heading text-3xl font-semibold text-price">PKR {product.price.toLocaleString()}</p>
            )}
          </div>

          {factChips.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Key facts">
              {factChips.map((chip) => (
                <li
                  key={chip}
                  className="inline-flex items-center gap-1.5 rounded-full bg-background px-4 py-2 text-sm font-semibold text-foreground"
                >
                  {chip.startsWith("Made in") ? (
                    <MapPinIcon className="size-4 text-primary" aria-hidden="true" />
                  ) : (
                    <CheckIcon className="size-4 text-primary" aria-hidden="true" />
                  )}
                  {chip}
                </li>
              ))}
            </ul>
          )}

          {/* The first thing a visitor reads: the cached AI summary (clearly
              labelled), or the opening of the description when none exists. */}
          {product.ai_summary ? (
            <AiSummaryCard summary={product.ai_summary} variant="hero" />
          ) : (
            shortDescription && <p className="max-w-prose text-lg leading-relaxed text-foreground/80">{shortDescription}</p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <SampleRequestDialog productId={product.id} productName={product.name} />
            <Suspense
              fallback={
                <Button size="lg" variant="outline" className="h-14 px-7 text-lg" disabled>
                  Download Spec Sheet
                </Button>
              }
            >
              <DownloadSpecSheetButton product={product} />
            </Suspense>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/75">
            {["Clay tile maker since 1982", "Showrooms in Lahore & Islamabad", "Free samples on WhatsApp"].map((line) => (
              <li key={line} className="inline-flex items-center gap-1.5">
                <CheckIcon className="size-4 text-primary" aria-hidden="true" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SectionNav
        productId={product.id}
        productName={product.name}
        items={navItems}
        activeId={activeSection}
        top={headerHeight}
      />

      {storyCards.length > 0 ? (
        <ProductStory
          product={product}
          cards={storyCards}
          images={galleryImages}
          activeId={activeSection}
          stickyTop={headerHeight + 64}
        />
      ) : (
        product.ai_summary && (
          <section className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6">
            <AiSummaryCard summary={product.ai_summary} />
          </section>
        )
      )}

      {productFaqs.length > 0 && (
        <section
          id="faq"
          className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12 lg:py-20"
          style={{ scrollMarginTop: headerHeight + 80 }}
        >
          <div className="flex flex-col items-start gap-4">
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">Questions buyers ask</h2>
            <p className="text-lg text-foreground/75">
              Can't find your answer? Our team replies on WhatsApp, Monday to Saturday.
            </p>
            <SampleRequestDialog
              productId={product.id}
              productName={product.name}
              label="Ask a question"
              triggerClassName="h-12 px-6 text-base"
            />
          </div>
          <div className="border-t border-border [&_[data-slot=accordion-content]]:text-base [&_[data-slot=accordion-content]]:leading-relaxed [&_[data-slot=accordion-trigger]]:py-5 [&_[data-slot=accordion-trigger]]:text-lg [&_[data-slot=accordion-trigger]]:font-semibold">
            <FaqAccordion faqs={productFaqs} withHeading={false} openFirst />
          </div>
        </section>
      )}

      {/* Sample CTA band */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 lg:pb-20">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-border p-8 sm:p-10 md:flex-row md:items-center">
          <div className="flex max-w-xl flex-col gap-2">
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">Want to see it in your space?</h2>
            <p className="text-lg text-muted-foreground">
              Tell us your city and the area to cover. We reply on WhatsApp with a free sample and a bulk quote.
            </p>
          </div>
          <SampleRequestDialog productId={product.id} productName={product.name} label="Ask on WhatsApp" />
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 border-t border-border px-4 py-16 sm:px-6">
        <ProductRail
          title="Similar Products"
          emptyCopy="No other products in this category yet."
          products={relatedProducts.products}
          isLoading={relatedProducts.isLoading}
          hideWhenEmpty
        />

        <CompareTable product={product} comparableProducts={comparableProducts.products} />

        <ProductRail
          title="Explore More Products"
          emptyCopy="More products are on the way."
          viewAllTo="/products"
          products={exploreProducts.products}
          isLoading={exploreProducts.isLoading}
          hideWhenEmpty
        />
      </div>
      <div className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <RelatedPosts keywords={keywordsOf(product.name, product.category_name)} />
      </div>
    </main>
  )
}
