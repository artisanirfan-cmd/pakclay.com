import type { LucideIcon } from "lucide-react"
import {
  EyeIcon,
  FileTextIcon,
  InfoIcon,
  MapPinIcon,
  RulerIcon,
  StoreIcon,
  WrenchIcon,
} from "lucide-react"
import { MarkdownContent } from "@/components/blog/markdown-content"
import { StorageImage } from "@/components/shared/storage-image"
import { SpecBlock } from "@/components/pdp/spec-block"
import { imageAlt } from "@/lib/seo/image-names"
import { cn } from "@/lib/utils"
import type { DescriptionSection } from "@/lib/pdp/description-sections"
import type { ProductDetail } from "@/types/product"

export type StoryCard =
  | { id: string; label: string; kind: "lead"; markdown: string }
  | { id: string; label: string; kind: "section"; section: DescriptionSection }
  | { id: string; label: string; kind: "specs" }

interface ProductStoryProps {
  product: ProductDetail
  cards: StoryCard[]
  images: string[]
  activeId: string | null
  /** Distance from the top of the viewport the sticky photo and anchors clear (header + section bar). */
  stickyTop: number
}

function iconFor(title: string): LucideIcon {
  if (/look|design|colou?r|pattern|finish/i.test(title)) return EyeIcon
  if (/where|use|works|best for|suits/i.test(title)) return MapPinIcon
  if (/care|fix|install|lay|tip|maint/i.test(title)) return WrenchIcon
  if (/see it|order|visit|sample|showroom|buy/i.test(title)) return StoreIcon
  if (/know|detail|spec|note/i.test(title)) return InfoIcon
  return FileTextIcon
}

function CardHeading({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-badge-accent text-badge-accent-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <h2 className="font-heading text-2xl font-bold">{title}</h2>
    </div>
  )
}

// PDP "story" section (2026-12-04 redesign, Idea A + B chips/lead/tiles):
// description cards scroll on the left and fade up as they enter; on the
// right one product photo stays in view and crossfades to the next real
// photo as each card becomes the one being read. With one photo it simply
// stays put; with none the cards take the full width. On phones the photo
// sits above the cards (not sticky). Motion is CSS-only and switched off for
// prefers-reduced-motion (see `pdp-reveal` in index.css).
export function ProductStory({ product, cards, images, activeId, stickyTop }: ProductStoryProps) {
  if (cards.length === 0) return null

  const activeIndex = Math.max(0, cards.findIndex((c) => c.id === activeId))
  const photoIndex = images.length > 0 ? activeIndex % images.length : 0
  const hasMedia = images.length > 0
  const altFor = (i: number) =>
    imageAlt(
      images[i],
      i === 0 && product.seo?.image_alt ? product.seo.image_alt : `${product.name}, photo ${i + 1} of ${images.length}`,
    )

  return (
    <section className="bg-muted py-14 lg:py-20" aria-label={`About ${product.name}`}>
      <div
        className={cn(
          "mx-auto flex w-full max-w-6xl flex-col-reverse gap-10 px-4 sm:px-6 lg:flex-row lg:items-start lg:gap-12",
          !hasMedia && "max-w-3xl",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {cards.map((card) => {
            const isActive = card.id === activeId
            const cardClass = cn(
              "pdp-reveal rounded-3xl border bg-background p-6 transition-[border-color,box-shadow] duration-300 sm:p-8",
              isActive ? "border-primary shadow-[0_12px_32px_-12px_rgb(37_99_235_/_0.28)]" : "border-border",
            )
            const style = { scrollMarginTop: stickyTop + 16 }

            if (card.kind === "lead") {
              return (
                <article key={card.id} id={card.id} className={cardClass} style={style}>
                  <p className="mb-3 text-sm font-bold tracking-[0.08em] text-primary uppercase">About this tile</p>
                  <MarkdownContent className="space-y-4 text-lg leading-relaxed font-medium text-foreground sm:text-2xl sm:leading-relaxed sm:font-semibold">
                    {card.markdown}
                  </MarkdownContent>
                </article>
              )
            }

            if (card.kind === "specs") {
              return (
                <article key={card.id} id={card.id} className={cardClass} style={style}>
                  <CardHeading icon={RulerIcon} title="Specification" />
                  <SpecBlock product={product} />
                  {!product.size && (
                    <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-base text-foreground/80">
                      Size and thickness are not listed online yet. Confirm them before you order.
                    </p>
                  )}
                </article>
              )
            }

            const { section } = card
            return (
              <article key={card.id} id={card.id} className={cardClass} style={style}>
                <CardHeading icon={iconFor(section.title)} title={section.title} />
                {section.tiles.length > 0 && (
                  <ul className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {section.tiles.map((tile) => (
                      <li key={tile.title} className="rounded-2xl border border-border p-4">
                        <MapPinIcon className="mb-2 size-5 text-primary" aria-hidden="true" />
                        <p className="font-heading text-base font-bold">{tile.title}</p>
                        {tile.text && <p className="mt-1 text-base leading-snug text-foreground/75">{tile.text}</p>}
                      </li>
                    ))}
                  </ul>
                )}
                {section.markdown && (
                  <MarkdownContent className="space-y-4 text-lg leading-relaxed text-foreground/85">
                    {section.markdown}
                  </MarkdownContent>
                )}
              </article>
            )
          })}
        </div>

        {hasMedia && (
          <div className="min-w-0 flex-1 lg:sticky" style={{ top: stickyTop + 16 }}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-border lg:aspect-[4/5]">
              {images.map((url, i) => {
                // Only the current photo and its neighbours are mounted, so a
                // product with many photos doesn't download them all up front;
                // the neighbours are what the crossfade fades from and to.
                const n = images.length
                const near = i === photoIndex || i === (photoIndex + 1) % n || i === (photoIndex - 1 + n) % n
                if (!near) return null
                return (
                <StorageImage
                  key={url}
                  src={url}
                  alt={i === photoIndex ? altFor(i) : ""}
                  width={640}
                  height={800}
                  widths={[480, 800, 1200]}
                  sizes="(min-width: 1024px) 560px, 100vw"
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none",
                    i === photoIndex ? "opacity-100" : "opacity-0",
                  )}
                />
                )
              })}
              {images.length > 1 && (
                <div
                  className="absolute right-4 bottom-4 flex gap-1.5 rounded-full bg-foreground/70 px-3 py-2"
                  aria-hidden="true"
                >
                  {images.map((url, i) => (
                    <span
                      key={url}
                      className={cn(
                        "h-2 rounded-full bg-white transition-all duration-300",
                        i === photoIndex ? "w-5 opacity-100" : "w-2 opacity-50",
                      )}
                    />
                  ))}
                </div>
              )}
            </div>
            {images.length > 1 && (
              <p className="mt-3 hidden text-sm text-muted-foreground lg:block">
                The photo changes as you read: {images.length} real photos of this product.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
