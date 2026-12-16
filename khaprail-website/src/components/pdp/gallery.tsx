import { useState } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { StorageImage } from "@/components/shared/storage-image"
import { imageAlt } from "@/lib/seo/image-names"
import { cn } from "@/lib/utils"
import { dedupeImages } from "@/lib/pdp/images"
import { ZoomableHeroImage } from "./zoomable-hero-image"
import { ProductLightbox } from "./product-lightbox"

interface GalleryProps {
  productName: string
  coverImageUrl: string | null
  productImages: { image_url: string }[]
  /** Descriptive alt for the photo (the product SEO pack's image_alt); falls back to the product name. */
  heroAlt?: string | null
}


// PDP gallery (Option B redesign, 2026-11-05): one large photo with hover
// zoom + click-to-open lightbox, and a thumbnail strip under it listing every
// real photo the product has (previously only a single second thumbnail was
// shown). The hero photo is a likely LCP element, so it loads eagerly
// (`priority` inside ZoomableHeroImage). With a single photo no strip renders.
export function Gallery({ productName, coverImageUrl, productImages, heroAlt }: GalleryProps) {
  const images = dedupeImages(coverImageUrl, productImages)
  const [activeIndex, setActiveIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const heroImageUrl = images[activeIndex] ?? images[0] ?? null

  function openLightbox() {
    if (images.length === 0) return
    setLightboxIndex(Math.max(0, activeIndex))
    setLightboxOpen(true)
  }

  function handleLightboxClose() {
    setLightboxOpen(false)
    // Keep the inline photo in step with whatever the visitor last viewed full-screen.
    if (lightboxIndex >= 0 && lightboxIndex < images.length) setActiveIndex(lightboxIndex)
  }

  const step = (delta: number) => setActiveIndex((i) => (i + delta + images.length) % images.length)

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative">
        <ZoomableHeroImage
          src={heroImageUrl}
          alt={imageAlt(heroImageUrl, activeIndex === 0 ? (heroAlt ?? productName) : `${productName}, photo ${activeIndex + 1}`)}
          onOpenLightbox={openLightbox}
          className="aspect-[4/3] lg:aspect-[5/4]"
        />
        {images.length > 1 && (
          <>
            <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-foreground/75 px-3 py-1 text-sm font-semibold text-white">
              {activeIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous photo"
              className="absolute top-1/2 left-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md transition hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronLeftIcon className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next photo"
              className="absolute top-1/2 right-3 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-foreground shadow-md transition hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <ChevronRightIcon className="size-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label={`Photos of ${productName}`}>
          {images.map((url, index) => (
            <li key={url} className="shrink-0">
              <button
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Show photo ${index + 1} of ${images.length}`}
                aria-current={index === activeIndex}
                className={cn(
                  "block size-16 overflow-hidden rounded-xl bg-muted outline-none ring-2 ring-offset-2 ring-offset-background transition focus-visible:ring-ring sm:size-20",
                  index === activeIndex ? "ring-primary" : "ring-transparent hover:ring-border",
                )}
              >
                <StorageImage src={url} alt={imageAlt(url, "")} width={80} height={80} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ProductLightbox
        open={lightboxOpen}
        onClose={handleLightboxClose}
        images={images}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        productName={productName}
      />
    </div>
  )
}
