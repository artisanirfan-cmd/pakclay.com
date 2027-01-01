import { lazy } from "react"
import { useDocumentHead } from "@/hooks/use-document-head"
import { Hero } from "@/components/home/hero"
import { WhyPakClay } from "@/components/home/why-pak-clay"
import { FeaturedCategoriesRow } from "@/components/home/featured-categories-row"
import { DeferredSection } from "@/components/shared/deferred-section"

// Everything below the fold is a lazy chunk (fetched when its DeferredSection
// mounts), so the entry script only carries the hero and the first two sections.
const lazySection = <T extends string>(load: () => Promise<Record<T, React.ComponentType>>, name: T) =>
  lazy(() => load().then((m) => ({ default: m[name] })))
const HomeGuide = lazySection(() => import("@/components/home/home-guide"), "HomeGuide")
const OffersSection = lazySection(() => import("@/components/home/offers-section"), "OffersSection")
const FeatureRow = lazySection(() => import("@/components/home/feature-row"), "FeatureRow")
const BestSellersSection = lazySection(() => import("@/components/home/best-sellers-section"), "BestSellersSection")
const Heritage = lazySection(() => import("@/components/home/heritage"), "Heritage")
const TrendingCategoriesGrid = lazySection(() => import("@/components/home/trending-categories-grid"), "TrendingCategoriesGrid")
const CategoryShowcase = lazySection(() => import("@/components/home/category-showcase"), "CategoryShowcase")
const LifestyleTilesSection = lazySection(() => import("@/components/home/lifestyle-tiles-section"), "LifestyleTilesSection")
const ShopByCategorySection = lazySection(() => import("@/components/home/shop-by-category-section"), "ShopByCategorySection")
const TrendingTilesSection = lazySection(() => import("@/components/home/trending-tiles-section"), "TrendingTilesSection")
const NewArrivalsSection = lazySection(() => import("@/components/home/new-arrivals-section"), "NewArrivalsSection")
const VideosSection = lazySection(() => import("@/components/home/videos-section"), "VideosSection")
const DownloadCta = lazySection(() => import("@/components/home/download-cta"), "DownloadCta")

// Section order per 10-HOMEPAGE-SPEC.md: Hero -> Featured Categories ->
// 3-image feature row -> Best Sellers -> Trending/Categories grid ->
// New Arrivals -> Footer (rendered by SiteLayout, not here). Heritage
// ("Est. 1982 — A Lahore Craft, Still Going") was moved 2026-09-10 from
// its original spot (between Best Sellers and Trending Categories) to sit
// last, directly above the footer, per request — see 00-PROGRESS.md.
// Videos/Download CTA aren't in that target order but are kept (moved
// earlier) rather than deleted — both are real, already-built,
// honest-data-backed sections; see 00-PROGRESS.md for this adaptation.
// Category Showcase (warm-panel 3-photo section, distinct from the earlier
// 3-image feature row) was added after Trending Categories per its own
// request — see 00-PROGRESS.md. Shop by Category (tabbed category browser +
// product carousel) was added after Category Showcase for the same reason —
// neither is in the spec's confirmed order, but both are real, data-driven
// additions rather than one-off requests to delete. Lifestyle Tiles ("Tiles
// for Every Space") was added after Category Showcase for the same
// reason — an admin-curated editorial alternative that does the same
// "browse by space" job differently, kept alongside Category Showcase
// rather than replacing it, per request. Offers ("Offers, Available Now")
// was added after Featured Categories, near the top — real always-true
// capabilities (free samples/bulk pricing/delivery/new-customer welcome),
// never a percentage-off discount, since no live promotion is confirmed;
// fully admin-editable so real terms can replace the placeholder wording
// later with no code change — see 00-PROGRESS.md. Trending in Tiles (fixed
// 4-slot bento grid) was added after Shop by Category for the same
// reason — a new, admin-curated section, not in the spec's confirmed
// order, kept alongside everything else rather than replacing it.
export function Home() {
  useDocumentHead({
    title: "Pak Clay — Clay & Terracotta Tile Manufacturer in Lahore",
    fullTitle: true,
    description:
      "Pak Clay is a direct clay and terracotta tile manufacturer in Lahore, making tiles since 1982. Buy from the factory, customise any colour or design, and request a free sample.",
    path: "/",
  })
  return (
    <main className="flex-1">
      <Hero />
      <FeaturedCategoriesRow />
      <WhyPakClay />
      {/* Everything below is deferred (see DeferredSection): it mounts when it
          nears the viewport, or one section at a time in idle time, instead of
          all inside the first render that blocks the hero. Each is revealed
          700px before it scrolls into view, so its (viewport-dependent) real
          height is never seen changing. */}
      <DeferredSection>
        <OffersSection />
      </DeferredSection>
      <DeferredSection>
        <FeatureRow />
      </DeferredSection>
      <DeferredSection>
        <BestSellersSection />
      </DeferredSection>
      <DeferredSection>
        <TrendingCategoriesGrid />
      </DeferredSection>
      <DeferredSection>
        <CategoryShowcase />
      </DeferredSection>
      <DeferredSection>
        <LifestyleTilesSection />
      </DeferredSection>
      <DeferredSection>
        <ShopByCategorySection />
      </DeferredSection>
      <DeferredSection>
        <TrendingTilesSection />
      </DeferredSection>
      <DeferredSection>
        <NewArrivalsSection />
      </DeferredSection>
      <DeferredSection>
        <VideosSection />
      </DeferredSection>
      <DeferredSection>
        <DownloadCta />
      </DeferredSection>
      <DeferredSection>
        <HomeGuide />
      </DeferredSection>
      <DeferredSection>
        <Heritage />
      </DeferredSection>
    </main>
  )
}
